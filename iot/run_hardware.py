"""Stream live measurements from a real ESP32 + HX711 scale into the BIOT Backend.

Pipeline:
    ESP32 + HX711 (USB-C / COM5)
      -> Esp32SerialBridge (UZ-001)
      -> Local MQTT Broker (biot/nodes/UZ-001/measurement)
      -> BiotGateway (BR-001 + SQLite store-and-forward queue)
      -> BIOT NestJS Backend (POST /measurement/ingest -> GET /stockOverview/load)

Examples (run from iot/):
    # Stream live weights to local NestJS backend (http://127.0.0.1:3000):
    .\\.venv\\Scripts\\python run_hardware.py

    # Stream live weights to your Render.com cloud backend:
    .\\.venv\\Scripts\\python run_hardware.py --backend-url https://<your-service>.onrender.com

    # Run a fixed 10-second capture (useful for automated checks):
    .\\.venv\\Scripts\\python run_hardware.py --duration 10
"""

from __future__ import annotations

import argparse
import logging
import sys
import time
from pathlib import Path

from broker.local_broker import ThreadedMQTTBroker
from common.config import BackendConfig, MQTTConfig
from gateway.backend_client import BackendError, BiotBackendClient
from gateway.iot_gateway import BiotGateway
from node.serial_bridge import Esp32SerialBridge, detect_esp32_port

logger = logging.getLogger("biot.hardware")


def _print_overview(client: BiotBackendClient, product_id: str | None = "PRD-001") -> None:
    try:
        overview = client.load_stock_overview(product_id=product_id)
    except BackendError as exc:
        logger.warning("Could not load stockOverview/load: %s", exc)
        return
    for prd in overview.get("productList") or []:
        points = ", ".join(
            f"{p['weighingPointId']}={p['stockEstimate']}ks ({p['measurementStatus']})"
            for p in prd.get("weighingPointList", [])
        )
        logger.info(
            "STOCK %s (%s): total=%s ks | min=%s ks | status=%s | [%s]",
            prd["productId"],
            prd["productName"],
            prd["stockEstimate"],
            prd["minimumStock"],
            prd["minimumStockStatus"],
            points,
        )


def main() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)-7s [%(name)s] %(message)s",
    )
    parser = argparse.ArgumentParser(description="Stream live ESP32 HX711 hardware into BIOT Gateway & Backend.")
    parser.add_argument("--port", default="auto", help="ESP32 serial port (e.g. COM5, or 'auto')")
    parser.add_argument("--baud", type=int, default=115200, help="Serial baud rate")
    parser.add_argument("--node-id", default="UZ-001", help="BIOT IoT nodeId")
    parser.add_argument("--gateway-id", default="BR-001", help="BIOT Gateway ID")
    parser.add_argument("--backend-url", default="http://127.0.0.1:3000", help="BIOT NestJS backend URL")
    parser.add_argument("--backend-timeout", type=float, default=30.0, help="HTTP timeout in seconds")
    parser.add_argument("--db-path", default="biot_hardware_queue.db", help="SQLite retention queue DB path")
    parser.add_argument("--duration", type=float, default=0.0, help="Stop after N seconds (0 = run until Ctrl+C)")
    args = parser.parse_args()

    port = detect_esp32_port() if args.port.lower() == "auto" else args.port
    if not port:
        logger.error("No ESP32 USB-UART (CP210x/CH340) port detected. Specify --port COMx explicitly.")
        sys.exit(1)

    backend_cfg = BackendConfig(base_url=args.backend_url, timeout_s=args.backend_timeout)
    backend_client = BiotBackendClient(backend_cfg)

    logger.info("Checking BIOT backend at %s/health ...", backend_cfg.base_url)
    try:
        health = backend_client.wait_for_health(max_wait_s=min(15.0, args.backend_timeout))
        logger.info("Backend healthy: status=%s storage=%s", health.get("status"), health.get("storage"))
    except BackendError as exc:
        logger.warning("Backend unreachable (%s) — gateway will buffer live measurements in SQLite.", exc)

    broker = ThreadedMQTTBroker(host="127.0.0.1", port=0)
    broker.start()
    mqtt_cfg = MQTTConfig(host=broker.host, port=broker.port)

    gateway = BiotGateway(
        gateway_id=args.gateway_id,
        mqtt_config=mqtt_cfg,
        backend_config=backend_cfg,
        db_path=Path(args.db_path),
        forward_interval_s=0.5,
        retry_backoff_s=2.0,
    )
    bridge = Esp32SerialBridge(
        port=port,
        baudrate=args.baud,
        node_id=args.node_id,
        mqtt_config=mqtt_cfg,
    )

    try:
        gateway.start()
        bridge.start()
        logger.info("Streaming LIVE hardware from %s (%s -> %s -> %s). Press Ctrl+C to stop.",
                    port, args.node_id, args.gateway_id, backend_cfg.base_url)
        started = time.monotonic()
        last_overview = 0.0
        while True:
            time.sleep(0.5)
            now = time.monotonic()
            if bridge.published_count > 0 and (now - last_overview) >= 4.0:
                _print_overview(backend_client)
                last_overview = now
            if args.duration > 0 and (now - started) >= args.duration:
                break
        _print_overview(backend_client)
        logger.info("Final Gateway SQLite Queue Stats: %s", gateway.queue.stats())
    except KeyboardInterrupt:
        logger.info("Stopping live hardware stream...")
    finally:
        bridge.stop()
        gateway.stop()
        broker.stop()


if __name__ == "__main__":
    main()
