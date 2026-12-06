/**
 * BIOT Automatic Inventory Monitoring – ESP32 + HX711 Weighing Node Firmware
 * Course: BIOT – Tým 4 (Unicorn University)
 *
 * Dual-transport firmware aligned 1:1 with the BIOT Gateway (BR-001):
 *   1. USB Serial Bridge mode (default when WIFI_SSID is unset/placeholder):
 *      Emits structured `BIOT_JSON:{...}` lines over USB-C (115200 baud) for
 *      `iot/run_hardware.py` -> local MQTT broker -> BiotGateway -> NestJS Backend.
 *   2. Direct Wi-Fi + MQTT mode (when real WIFI_SSID is configured in config.h):
 *      Publishes directly to:
 *        - biot/nodes/{NODE_ID}/measurement  (QoS 1)
 *        - biot/nodes/{NODE_ID}/status       (retained + LWT)
 *        - biot/nodes/{NODE_ID}/commands     (subscribed downlink)
 *        - biot/nodes/{NODE_ID}/ack          (command acknowledgement)
 *
 * Serial commands (115200 baud, works in both modes):
 *   t [idx]               -> Tare channel idx (default 0)
 *   c <grams> [idx]       -> Calibrate channel idx with known weight in grams
 *   measure               -> Trigger immediate measurement cycle
 */

#include <Arduino.h>
#include <ArduinoJson.h>
#include <HX711.h>
#include <PubSubClient.h>
#include <WiFi.h>
#include <time.h>

#include "../include/config.h"

namespace {

WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);
HX711 scales[CHANNEL_COUNT];
float activeScaleFactors[CHANNEL_COUNT];

uint32_t measurementIntervalMs = DEFAULT_INTERVAL_MS;
uint32_t lastMeasurementMs = 0;
uint32_t sequenceCounter = 0;
bool measureNowRequested = false;
bool wifiEnabled = false;

String topicMeasurement;
String topicStatus;
String topicCommands;
String topicAck;

bool isWifiConfigured() {
    return strlen(WIFI_SSID) > 0 && strcmp(WIFI_SSID, "YOUR_WIFI_SSID") != 0;
}

String utcNowIso8601() {
    struct tm timeinfo;
    if (!wifiEnabled || !getLocalTime(&timeinfo, 50)) {
        return "";
    }
    char buf[32];
    strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%S.000Z", &timeinfo);
    return String(buf);
}

String buildMeasurementId(const char* sourceId) {
    sequenceCounter++;
    struct tm timeinfo;
    char stamp[24];
    if (wifiEnabled && getLocalTime(&timeinfo, 50)) {
        strftime(stamp, sizeof(stamp), "%Y%m%d%H%M%S", &timeinfo);
    } else {
        snprintf(stamp, sizeof(stamp), "UP%08lu", static_cast<unsigned long>(millis()));
    }
    String safeSource(sourceId);
    safeSource.replace("/", "-");

    char seqBuf[12];
    snprintf(seqBuf, sizeof(seqBuf), "%04lu", static_cast<unsigned long>(sequenceCounter));
    return "M-" + String(stamp) + "-" + safeSource + "-" + String(seqBuf);
}

void sortFloatArray(float* arr, size_t n) {
    for (size_t i = 1; i < n; ++i) {
        float key = arr[i];
        int j = static_cast<int>(i) - 1;
        while (j >= 0 && arr[j] > key) {
            arr[j + 1] = arr[j];
            j--;
        }
        arr[j + 1] = key;
    }
}

void publishStatus(const char* statusValue) {
    if (!wifiEnabled || !mqttClient.connected()) {
        return;
    }
    JsonDocument doc;
    doc["nodeId"] = NODE_ID;
    doc["status"] = statusValue;
    JsonArray sources = doc["sourceIds"].to<JsonArray>();
    for (size_t i = 0; i < CHANNEL_COUNT; ++i) {
        sources.add(CHANNELS[i].sourceId);
    }
    String ts = utcNowIso8601();
    if (ts.length() > 0) {
        doc["timestamp"] = ts;
    }

    String payload;
    serializeJson(doc, payload);
    mqttClient.publish(topicStatus.c_str(), payload.c_str(), true);
}

void handleCommand(char* topic, byte* payload, unsigned int length) {
    JsonDocument doc;
    DeserializationError err = deserializeJson(doc, payload, length);
    if (err) {
        Serial.printf("[%s] Invalid command JSON: %s\n", NODE_ID, err.c_str());
        return;
    }

    const char* command = doc["command"] | "";
    const char* requestId = doc["requestId"] | "";

    JsonDocument ack;
    ack["nodeId"] = NODE_ID;
    ack["requestId"] = requestId;
    ack["command"] = command;
    ack["timestamp"] = utcNowIso8601();
    ack["ok"] = true;

    if (strcmp(command, "measure_now") == 0) {
        measureNowRequested = true;
        ack["detail"] = "immediate measurement scheduled";
    } else if (strcmp(command, "set_interval") == 0) {
        float sec = doc["params"]["intervalSeconds"] | 0.0f;
        if (sec >= 0.5f) {
            measurementIntervalMs = static_cast<uint32_t>(sec * 1000.0f);
            ack["detail"] = "interval updated";
        } else {
            ack["ok"] = false;
            ack["detail"] = "intervalSeconds must be >= 0.5";
        }
    } else if (strcmp(command, "tare") == 0) {
        size_t idx = doc["params"]["channelIndex"] | 0;
        if (idx < CHANNEL_COUNT) {
            scales[idx].tare(10);
            ack["detail"] = "channel tared";
        } else {
            ack["ok"] = false;
            ack["detail"] = "invalid channelIndex";
        }
    } else {
        ack["ok"] = false;
        ack["detail"] = "unsupported command";
    }

    String out;
    serializeJson(ack, out);
    if (wifiEnabled && mqttClient.connected()) {
        mqttClient.publish(topicAck.c_str(), out.c_str(), false);
    }
}

void handleSerialInput() {
    if (!Serial.available()) {
        return;
    }
    String line = Serial.readStringUntil('\n');
    line.trim();
    if (line.length() == 0) {
        return;
    }

    if (line.equalsIgnoreCase("measure")) {
        measureNowRequested = true;
        return;
    }

    char cmd = tolower(line.charAt(0));
    if (cmd == 't') {
        size_t idx = 0;
        if (line.length() > 1) {
            idx = static_cast<size_t>(line.substring(1).toInt());
        }
        if (idx < CHANNEL_COUNT) {
            scales[idx].tare(10);
            Serial.printf("[%s] Tared %s (new zeroOffset=%ld)\n",
                          NODE_ID, CHANNELS[idx].sourceId, scales[idx].get_offset());
            measureNowRequested = true;
        }
    } else if (cmd == 'c') {
        String rest = line.substring(1);
        rest.trim();
        int spaceIdx = rest.indexOf(' ');
        float knownGrams = (spaceIdx > 0) ? rest.substring(0, spaceIdx).toFloat() : rest.toFloat();
        size_t idx = (spaceIdx > 0) ? static_cast<size_t>(rest.substring(spaceIdx + 1).toInt()) : 0;
        if (knownGrams > 0.0f && idx < CHANNEL_COUNT) {
            double rawNet = scales[idx].get_value(15);
            if (fabs(rawNet) >= 10.0) {
                activeScaleFactors[idx] = static_cast<float>(rawNet / knownGrams);
                scales[idx].set_scale(activeScaleFactors[idx]);
                Serial.printf("[%s] Calibrated %s -> scaleFactor=%.4f\n",
                              NODE_ID, CHANNELS[idx].sourceId, activeScaleFactors[idx]);
                measureNowRequested = true;
            }
        }
    }
}

void ensureWiFiConnected() {
    if (!wifiEnabled || WiFi.status() == WL_CONNECTED) {
        return;
    }
    Serial.printf("[%s] Connecting to Wi-Fi '%s'...\n", NODE_ID, WIFI_SSID);
    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    uint32_t start = millis();
    while (WiFi.status() != WL_CONNECTED && (millis() - start) < 10000) {
        delay(250);
        Serial.print(".");
    }
    if (WiFi.status() == WL_CONNECTED) {
        Serial.printf("\n[%s] Wi-Fi connected, IP=%s\n", NODE_ID, WiFi.localIP().toString().c_str());
        configTime(0, 0, NTP_SERVER_1, NTP_SERVER_2);
    } else {
        Serial.printf("\n[%s] Wi-Fi timeout — continuing in USB Serial mode\n", NODE_ID);
    }
}

void ensureMqttConnected() {
    if (!wifiEnabled || WiFi.status() != WL_CONNECTED || mqttClient.connected()) {
        return;
    }

    JsonDocument willDoc;
    willDoc["nodeId"] = NODE_ID;
    willDoc["status"] = "offline";
    String ts = utcNowIso8601();
    if (ts.length() > 0) {
        willDoc["timestamp"] = ts;
    }
    String willPayload;
    serializeJson(willDoc, willPayload);

    String clientId = "biot-node-" + String(NODE_ID);
    bool connected = strlen(MQTT_USER) > 0
        ? mqttClient.connect(clientId.c_str(), MQTT_USER, MQTT_PASS, topicStatus.c_str(), 1, true, willPayload.c_str())
        : mqttClient.connect(clientId.c_str(), topicStatus.c_str(), 1, true, willPayload.c_str());

    if (connected) {
        Serial.printf("[%s] MQTT connected to %s:%u\n", NODE_ID, MQTT_HOST, MQTT_PORT);
        mqttClient.subscribe(topicCommands.c_str(), 1);
        publishStatus("online");
    } else {
        Serial.printf("[%s] MQTT connect failed (rc=%d)\n", NODE_ID, mqttClient.state());
    }
}

void measureAndPublishChannel(size_t index) {
    const ChannelHardwareConfig& cfg = CHANNELS[index];
    HX711& scale = scales[index];

    float samples[SAMPLES_PER_READING];
    bool sensorReady = true;

    for (size_t i = 0; i < SAMPLES_PER_READING; ++i) {
        if (!scale.wait_ready_timeout(500)) {
            sensorReady = false;
            break;
        }
        samples[i] = scale.get_units(1);
        delay(SAMPLE_DELAY_MS);
    }

    float measuredWeight = -99.9f;
    float spread = 0.0f;
    const char* quality = "invalid";

    if (sensorReady) {
        sortFloatArray(samples, SAMPLES_PER_READING);
        measuredWeight = samples[SAMPLES_PER_READING / 2];
        spread = samples[SAMPLES_PER_READING - 1] - samples[0];

        // Clamp tiny sub-gram negative noise around empty scale to 0.00 g
        if (measuredWeight > -2.0f && measuredWeight < 0.0f) {
            measuredWeight = 0.0f;
        }

        if (measuredWeight < MIN_VALID_WEIGHT_G || measuredWeight > MAX_VALID_WEIGHT_G) {
            quality = "invalid";
        } else if (spread > STABILITY_SPREAD_THRESHOLD_G) {
            quality = "unstable";
        } else {
            quality = "validAndStable";
        }
    }

    JsonDocument doc;
    doc["nodeId"] = NODE_ID;
    doc["measurementId"] = buildMeasurementId(cfg.sourceId);
    doc["sourceId"] = cfg.sourceId;
    doc["measuredWeight"] = roundf(measuredWeight * 100.0f) / 100.0f;
    String ts = utcNowIso8601();
    if (ts.length() > 0) {
        doc["measuredAt"] = ts;
    }
    doc["measurementQuality"] = quality;
    doc["sampleCount"] = SAMPLES_PER_READING;
    doc["sampleSpreadG"] = roundf(spread * 1000.0f) / 1000.0f;

    String out;
    serializeJson(doc, out);

    // Always emit machine-readable JSON line over USB Serial for the local bridge
    Serial.print("BIOT_JSON:");
    Serial.println(out);

    // Also publish directly over MQTT when Wi-Fi is active
    if (wifiEnabled && mqttClient.connected()) {
        mqttClient.publish(topicMeasurement.c_str(), out.c_str(), false);
    }
}

} // namespace

void setup() {
    Serial.begin(115200);
    delay(400);

    // 80 MHz gives clean HX711 clock pulse timing on ESP32
    setCpuFrequencyMhz(80);

    topicMeasurement = "biot/nodes/" + String(NODE_ID) + "/measurement";
    topicStatus = "biot/nodes/" + String(NODE_ID) + "/status";
    topicCommands = "biot/nodes/" + String(NODE_ID) + "/commands";
    topicAck = "biot/nodes/" + String(NODE_ID) + "/ack";

    for (size_t i = 0; i < CHANNEL_COUNT; ++i) {
        scales[i].begin(CHANNELS[i].doutPin, CHANNELS[i].sckPin);
        activeScaleFactors[i] = CHANNELS[i].scaleFactor;
        scales[i].set_scale(activeScaleFactors[i]);
        if (CHANNELS[i].zeroOffset != 0L) {
            scales[i].set_offset(CHANNELS[i].zeroOffset);
        } else if (scales[i].wait_ready_timeout(1500)) {
            scales[i].tare(10);
        }
    }

    wifiEnabled = isWifiConfigured();
    if (wifiEnabled) {
        mqttClient.setServer(MQTT_HOST, MQTT_PORT);
        mqttClient.setBufferSize(512);
        mqttClient.setCallback(handleCommand);
        ensureWiFiConnected();
        ensureMqttConnected();
    } else {
        Serial.printf("[%s] Ready in USB-Serial Bridge mode (CPU=%uMHz, channels=%u)\n",
                      NODE_ID, getCpuFrequencyMhz(), static_cast<unsigned>(CHANNEL_COUNT));
    }

    // Trigger an immediate reading on startup
    measureNowRequested = true;
}

void loop() {
    handleSerialInput();

    if (wifiEnabled) {
        ensureWiFiConnected();
        ensureMqttConnected();
        mqttClient.loop();
    }

    const uint32_t now = millis();
    if (measureNowRequested || (now - lastMeasurementMs >= measurementIntervalMs)) {
        measureNowRequested = false;
        lastMeasurementMs = now;
        for (size_t i = 0; i < CHANNEL_COUNT; ++i) {
            measureAndPublishChannel(i);
        }
    }
}
