/*
 * Vistula University - ESP32 Hotspot Attendance Firmware
 * Configure the placeholders below before flashing:
 *   - WIFI_SSID      : Your local Wi-Fi or hotspot SSID
 *   - WIFI_PASSWORD  : Your Wi-Fi or hotspot password
 *   - SERVER_IP      : Host machine IP running attendance-api (Port 3001)
 *   - DEVICE_API_KEY : API key issued once by POST /api/v1/devices
 *   - TARGET_RFID    : RFID UID tag assigned to a test employee
 */

#include <WiFi.h>
#include <HTTPClient.h>

// ============================================================================
// 1. WI-FI / HOTSPOT CREDENTIALS
// ============================================================================
const char* WIFI_SSID      = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD  = "YOUR_WIFI_PASSWORD";

// ============================================================================
// 2. DASHBOARD DEVICE API KEY & TARGET RFID
// ============================================================================
const char* SERVER_IP      = "192.168.137.1";
const int   API_PORT       = 3001;
const char* DEVICE_API_KEY = "YOUR_DEVICE_API_KEY";
const char* TARGET_RFID    = "USOS_RFID_106"; // Sample RFID UID from seed/USOS fallback directory

#define BOOT_BUTTON_PIN 0
#define LED_PIN         2

String apiBaseUrl = "";
unsigned long lastHeartbeatMs = 0;

void sendHeartbeat() {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  String url = apiBaseUrl + "/devices/heartbeat";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-API-KEY", DEVICE_API_KEY);

  unsigned long uptimeSeconds = millis() / 1000;
  uint32_t freeHeap = ESP.getFreeHeap();
  String rssiStr = String(WiFi.RSSI()) + " dBm (Wi-Fi)";

  String payload = "{";
  payload += "\"firmwareVersion\":\"1.0.0-ESP32\",";
  payload += "\"freeHeap\":" + String(freeHeap) + ",";
  payload += "\"queueSize\":0,";
  payload += "\"uptime\":" + String(uptimeSeconds) + ",";
  payload += "\"networkStatus\":\"" + rssiStr + "\",";
  payload += "\"cpuLoad\":12,";
  payload += "\"temperature\":41";
  payload += "}";

  int httpCode = http.POST(payload);
  Serial.printf("[HEARTBEAT] POST %s -> HTTP %d\n", url.c_str(), httpCode);
  http.end();
}

void sendAttendanceScan() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[SCAN] Wi-Fi not connected!");
    return;
  }

  HTTPClient http;
  String url = apiBaseUrl + "/attendance";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-API-KEY", DEVICE_API_KEY);

  // Send ONLY the RFID UID: USOS_RFID_106
  String payload = String("{\"rfidUid\":\"") + TARGET_RFID + "\"}";

  Serial.printf("\n[SCAN] Sending RFID '%s' to %s ...\n", TARGET_RFID, url.c_str());
  int httpCode = http.POST(payload);
  String response = http.getString();

  Serial.printf("[SCAN] Response HTTP %d: %s\n\n", httpCode, response.c_str());
  http.end();
}

void setup() {
  Serial.begin(115200);
  delay(500);

  pinMode(BOOT_BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  Serial.println("\n====================================================");
  Serial.println("  Vistula University - ESP32 Attendance Terminal");
  Serial.printf("  Wi-Fi SSID     : %s\n", WIFI_SSID);
  Serial.printf("  Target RFID UID: %s\n", TARGET_RFID);
  Serial.println("====================================================");

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  Serial.printf("Connecting to Hotspot '%s'", WIFI_SSID);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  digitalWrite(LED_PIN, HIGH);

  // Use gateway IP (192.168.137.1 on Windows Hotspot) or fallback to SERVER_IP
  IPAddress gateway = WiFi.gatewayIP();
  String hostIp = (gateway[0] != 0) ? gateway.toString() : String(SERVER_IP);
  apiBaseUrl = "http://" + hostIp + ":" + String(API_PORT) + "/api/v1";

  Serial.println("\n[WIFI] Connected to Wi-Fi!");
  Serial.print("[WIFI] ESP32 IP Address : ");
  Serial.println(WiFi.localIP());
  Serial.print("[WIFI] Laptop API Server: ");
  Serial.println(apiBaseUrl);

  // 1. Send initial heartbeat so your device shows ONLINE on the Dashboard
  sendHeartbeat();
  lastHeartbeatMs = millis();

  // 2. Send sample attendance scan after initial connection
  delay(1000);
  sendAttendanceScan();
}

void loop() {
  // Keep the device ONLINE on the dashboard by sending a heartbeat every 15 seconds
  if (millis() - lastHeartbeatMs >= 15000) {
    lastHeartbeatMs = millis();
    sendHeartbeat();
  }

  // Optional: Press the BOOT button on the ESP32 board (wait 30s+) to send USOS_RFID_106 again
  if (digitalRead(BOOT_BUTTON_PIN) == LOW) {
    delay(60);
    if (digitalRead(BOOT_BUTTON_PIN) == LOW) {
      Serial.println("[BUTTON] BOOT button pressed -> sending USOS_RFID_106...");
      sendAttendanceScan();
      while (digitalRead(BOOT_BUTTON_PIN) == LOW) {
        delay(20);
      }
    }
  }
}
