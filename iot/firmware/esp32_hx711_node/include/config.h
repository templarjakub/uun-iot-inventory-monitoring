#pragma once

// --- Wi-Fi Configuration ----------------------------------------------------
// Leave WIFI_SSID as "YOUR_WIFI_SSID" (or "") to run in USB-Serial Bridge mode
// (works immediately over USB-C via `iot/run_hardware.py` with no Wi-Fi setup).
// Set your real SSID/password to enable direct Wi-Fi + MQTT publishing.
constexpr char WIFI_SSID[] = "YOUR_WIFI_SSID";
constexpr char WIFI_PASSWORD[] = "YOUR_WIFI_PASSWORD";

// --- Local MQTT Broker (IoT Gateway BR-001) ---------------------------------
constexpr char MQTT_HOST[] = "192.168.1.107";
constexpr uint16_t MQTT_PORT = 1883;
constexpr char MQTT_USER[] = "";
constexpr char MQTT_PASS[] = "";

// --- BIOT Node Identity (matches iotNode/connect in NestJS backend) ---------
constexpr char NODE_ID[] = "UZ-001";

// --- HX711 Channel Wiring & Calibration -------------------------------------
struct ChannelHardwareConfig {
    const char* sourceId;
    uint8_t doutPin;
    uint8_t sckPin;
    float scaleFactor; // Raw ADC counts per gram (calibrated per load cell)
    long zeroOffset;   // Raw ADC offset at 0 g (empty platform)
};

// Active hardware channels on ESP32-DevKitV1 (30-pin USB-C):
//   UZ-001/V1 -> Scale #1 wired to RX2 (GPIO 16) / D4 (GPIO 4), calibrated with 251 g
// Uncomment UZ-001/V2 once your second HX711 + 1 kg load cell is wired to D25 / D26.
constexpr ChannelHardwareConfig CHANNELS[] = {
    {"UZ-001/V1", 16, 4, -1972.7610f, -576785L},
    // {"UZ-001/V2", 25, 26, -1972.7610f, 0L},
};
constexpr size_t CHANNEL_COUNT = sizeof(CHANNELS) / sizeof(CHANNELS[0]);

// --- Acquisition & Stability Filter Parameters ------------------------------
constexpr uint32_t DEFAULT_INTERVAL_MS = 2000;
constexpr size_t SAMPLES_PER_READING = 5;
constexpr uint32_t SAMPLE_DELAY_MS = 40;
constexpr float STABILITY_SPREAD_THRESHOLD_G = 1.5f;
constexpr float MIN_VALID_WEIGHT_G = -5.0f;
constexpr float MAX_VALID_WEIGHT_G = 1200.0f; // 1 kg load cell (+20% margin)

// --- NTP Time Sync (UTC ISO-8601 measuredAt when Wi-Fi is enabled) ----------
constexpr char NTP_SERVER_1[] = "pool.ntp.org";
constexpr char NTP_SERVER_2[] = "time.nist.gov";
