"""USB-Serial to MQTT bridge for real ESP32 + HX711 BIOT weighing nodes.

Reads `BIOT_JSON:{...}` lines emitted by `iot/firmware/esp32_hx711_node` over
USB-C (115200 baud), enriches timestamps/IDs with authoritative UTC time when
running offline from NTP, validates against `NodeMeasurementMessage`, and
publishes onto the exact MQTT topics consumed by `BiotGateway` (`BR-001`).
"""

from __future__ import annotations

import json
import logging
import threading
import time
from datetime import datetime, timezone
from typing import Any

import paho.mqtt.client as mqtt
import serial
from serial.tools import list_ports

from common.config import MQTTConfig, Topics
from common.models import (
    NodeMeasurementMessage,
    NodeStatusMessage,
    PayloadValidationError,
    utc_now_iso,
)

logger = logging.getLogger("biot.esp32_bridge")

JSON_LINE_PREFIX = "BIOT_JSON:"


def detect_esp32_port() -> str | None:
    """Return the first likely ESP32 USB-to-UART COM port (CP210x / CH340 / USB-JTAG)."""
    ports = list(list_ports.comports())
    for p in ports:
        desc = f"{p.description} {p.manufacturer or ''} {p.hwid or ''}".lower()
        if any(tok in desc for tok in ("cp210", "silicon labs", "ch340", "ch9102", "10c4:ea60", "1a86:")):
            return p.device
    return None


def parse_esp32_json_line(
    line: str,
    default_node_id: str = "UZ-001",
    seq_hint: int = 1,
) -> NodeMeasurementMessage | None:
    """Parse a single serial line from ESP32 firmware into a validated NodeMeasurementMessage.

    Non-JSON informational log lines return None. Malformed BIOT_JSON lines raise PayloadValidationError.
    """
    stripped = line.strip()
    if not stripped.startswith(JSON_LINE_PREFIX):
        return None

    raw_json = stripped[len(JSON_LINE_PREFIX) :].strip()
    try:
        data: dict[str, Any] = json.loads(raw_json)
    except json.JSONDecodeError as exc:
        raise PayloadValidationError(f"Malformed BIOT_JSON from ESP32: {exc}") from exc

    if not isinstance(data, dict):
        raise PayloadValidationError("BIOT_JSON payload must be a JSON object")

    node_id = str(data.get("nodeId") or default_node_id).strip()
    source_id = str(data.get("sourceId") or "").strip()
    measured_at = str(data.get("measuredAt") or "").strip()
    if not measured_at or measured_at.startswith("1970-"):
        measured_at = utc_now_iso()

    # Build a globally unique measurementId using wall-clock UTC when ESP32 only had millis()
    raw_mid = str(data.get("measurementId") or "").strip()
    if not raw_mid or raw_mid.startswith("M-UP"):
        stamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S%f")[:-3]
        safe_src = source_id.replace("/", "-") or "V1"
        measurement_id = f"M-{stamp}-{safe_src}-{seq_hint:04d}"
    else:
        measurement_id = raw_mid

    enriched = {
        "nodeId": node_id,
        "measurementId": measurement_id,
        "sourceId": source_id,
        "measuredWeight": data.get("measuredWeight"),
        "measuredAt": measured_at,
        "measurementQuality": data.get("measurementQuality"),
        "sampleCount": data.get("sampleCount", 5),
        "sampleSpreadG": data.get("sampleSpreadG", 0.0),
    }
    return NodeMeasurementMessage.from_json(json.dumps(enriched))


class Esp32SerialBridge:
    """Bridges a physical ESP32 HX711 weighing node over USB Serial into the BIOT MQTT bus."""

    def __init__(
        self,
        port: str,
        baudrate: int = 115200,
        node_id: str = "UZ-001",
        mqtt_config: MQTTConfig | None = None,
        min_publish_interval_s: float = 0.0,
    ) -> None:
        self.port = port
        self.baudrate = baudrate
        self.node_id = node_id
        self.mqtt_config = mqtt_config or MQTTConfig()
        self.min_publish_interval_s = max(0.0, float(min_publish_interval_s))

        self._stop_event = threading.Event()
        self._connected = threading.Event()
        self._thread: threading.Thread | None = None
        self._serial: serial.Serial | None = None
        self._serial_lock = threading.Lock()
        self._seq = 0
        self._last_publish_by_source: dict[str, float] = {}
        self.published_count = 0
        self.latest_messages: dict[str, NodeMeasurementMessage] = {}

        self._client = mqtt.Client(
            mqtt.CallbackAPIVersion.VERSION2,
            client_id=f"biot-esp32-bridge-{self.node_id}",
            protocol=mqtt.MQTTv311,
        )
        if self.mqtt_config.username:
            self._client.username_pw_set(self.mqtt_config.username, self.mqtt_config.password)

        will_payload = NodeStatusMessage(nodeId=self.node_id, status="offline").to_json()
        self._client.will_set(
            Topics.node_status(self.node_id),
            payload=will_payload,
            qos=1,
            retain=True,
        )
        self._client.on_connect = self._on_connect
        self._client.on_message = self._on_message

    def _on_connect(self, client: mqtt.Client, _userdata: Any, _flags: Any, reason_code: Any, _props: Any) -> None:
        if int(reason_code.value if hasattr(reason_code, "value") else reason_code) == 0:
            self._connected.set()
            client.subscribe(Topics.node_commands(self.node_id), qos=1)
            status = NodeStatusMessage(
                nodeId=self.node_id,
                status="online",
                sourceIds=[f"{self.node_id}/V1"],
            ).to_json()
            client.publish(Topics.node_status(self.node_id), status, qos=1, retain=True)
            logger.info("[%s] Serial bridge connected to MQTT broker", self.node_id)

    def _on_message(self, _client: mqtt.Client, _userdata: Any, msg: mqtt.MQTTMessage) -> None:
        try:
            data = json.loads(msg.payload.decode("utf-8"))
        except Exception:
            return
        cmd = str(data.get("command") or "").strip().lower()
        if cmd == "measure_now":
            self.send_serial_command("measure")
        elif cmd == "tare":
            idx = int((data.get("params") or {}).get("channelIndex", 0))
            self.send_serial_command(f"t {idx}")

    def send_serial_command(self, cmd: str) -> None:
        with self._serial_lock:
            if self._serial and self._serial.is_open:
                self._serial.write((cmd.strip() + "\n").encode("utf-8"))
                self._serial.flush()

    def start(self, timeout_s: float = 5.0) -> None:
        self._stop_event.clear()
        self._connected.clear()

        self._client.connect(self.mqtt_config.host, self.mqtt_config.port, self.mqtt_config.keepalive)
        self._client.loop_start()
        if not self._connected.wait(timeout=timeout_s):
            self._client.loop_stop()
            raise RuntimeError("Timed out connecting ESP32 serial bridge to MQTT broker")

        ser = serial.Serial()
        ser.port = self.port
        ser.baudrate = self.baudrate
        ser.timeout = 0.5
        ser.dtr = False
        ser.rts = False
        ser.open()
        self._serial = ser
        logger.info("[%s] Opened ESP32 serial port %s @ %d baud", self.node_id, self.port, self.baudrate)

        self._thread = threading.Thread(target=self._read_loop, name=f"esp32-serial-{self.port}", daemon=True)
        self._thread.start()

    def _read_loop(self) -> None:
        while not self._stop_event.is_set():
            ser = self._serial
            if ser is None or not ser.is_open:
                break
            try:
                raw = ser.readline()
            except serial.SerialException as exc:
                logger.error("[%s] Serial read error: %s", self.node_id, exc)
                break
            if not raw:
                continue
            line = raw.decode("utf-8", errors="ignore").strip()
            if not line:
                continue

            try:
                self._seq += 1
                msg = parse_esp32_json_line(line, default_node_id=self.node_id, seq_hint=self._seq)
            except PayloadValidationError as exc:
                logger.warning("[%s] Ignoring malformed ESP32 line: %s", self.node_id, exc)
                continue

            if msg is None:
                logger.info("[%s][ESP32] %s", self.node_id, line)
                continue

            now = time.monotonic()
            last = self._last_publish_by_source.get(msg.sourceId, 0.0)
            if self.min_publish_interval_s > 0 and (now - last) < self.min_publish_interval_s:
                continue
            self._last_publish_by_source[msg.sourceId] = now

            self.latest_messages[msg.sourceId] = msg
            self._client.publish(Topics.node_measurement(msg.nodeId), msg.to_json(), qos=1)
            self.published_count += 1
            logger.info(
                "[%s] LIVE HARDWARE %s -> %.2fg (%s, spread=%.3fg) [%s]",
                msg.nodeId,
                msg.sourceId,
                msg.measuredWeight,
                msg.measurementQuality,
                msg.sampleSpreadG,
                msg.measurementId,
            )

    def stop(self) -> None:
        self._stop_event.set()
        if self._thread and self._thread.is_alive():
            self._thread.join(timeout=2.0)
        with self._serial_lock:
            if self._serial and self._serial.is_open:
                self._serial.close()
            self._serial = None
        if self._connected.is_set():
            offline = NodeStatusMessage(nodeId=self.node_id, status="offline").to_json()
            self._client.publish(Topics.node_status(self.node_id), offline, qos=1, retain=True)
        try:
            self._client.disconnect()
        except Exception:
            pass
        self._client.loop_stop()
