/**
 * FarmIT Zimbabwe — ESP32 LoRa Gateway + Web Server
 * ==================================================
 * Acts as the LoRa receiver for field sensor nodes AND
 * hosts the FarmIT dashboard as a WiFi hotspot.
 *
 * No XAMPP / MySQL / internet required — fully offline.
 *
 * Architecture:
 *   Field Node (LoRa TX)  ──[433 MHz]──>  ESP32 Gateway
 *                                         ├─ WiFi AP "FarmIT-ZW"
 *                                         ├─ Serves React SPA (SPIFFS)
 *                                         └─ REST API at /api/*
 *                                              Browser ── WiFi ──> Dashboard
 *
 * PIN MAP:
 *   LoRa: SCK=18, MISO=13, MOSI=23, CS=5, RST=14, DIO0=26
 *   Status: LED_BUILTIN=2
 */

#include <Arduino.h>
#include <SPI.h>
#include <LoRa.h>
#include <WiFi.h>
#include <WebServer.h>
#include <SPIFFS.h>
#include <ArduinoJson.h>
#include <vector>
#include <map>

// ===================== LoRa PINS =======================
#define LORA_SCK   18
#define LORA_MISO  13
#define LORA_MOSI  23
#define LORA_CS    5
#define LORA_RST   14
#define LORA_DIO0  26

// ===================== WiFi AP ==========================
const char *AP_SSID     = "FarmIT-ZW";
const char *AP_PASSWORD = "farmit2024";
const IPAddress AP_IP(192, 168, 4, 1);
const IPAddress AP_MASK(255, 255, 255, 0);

// ===================== HTTP =============================
WebServer server(80);

// ===================== Data Storage =====================
// In-memory stores (simple; no persistence across reboot)
struct SensorReading {
  float temperature;
  float humidity;
  int   soilMoisture;
  int   rainRaw;
  unsigned long timestamp;
};

struct NodeInfo {
  String nodeId;
  String name;
  String plot;
  String crop;
  String status;
  int    battery;
  int    signal;
  SensorReading lastReading;
  unsigned long lastSeen;
  std::vector<String> alerts;
};

std::map<String, NodeInfo> nodes;
int packetCount = 0;

// Seed nodes matching demo data
void seedNodes() {
  const char *ids[] = {"NODE_01","NODE_02","NODE_03","NODE_04","NODE_05"};
  const char *names[] = {"Plot A - Node 1","Plot A - Node 2","Plot B - Node 1","Plot C - Node 1","Plot D - Node 1"};
  const char *plots[] = {"A","A","B","C","D"};
  const char *crops[] = {"Maize SC403","Maize SC403","Maize SC719","Maize Pannar 53","Maize ZM521"};
  int batts[] = {4,3,5,1,2};
  int sigs[]  = {4,3,5,1,2};

  for (int i = 0; i < 5; i++) {
    NodeInfo n;
    n.nodeId = ids[i];
    n.name = names[i];
    n.plot = plots[i];
    n.crop = crops[i];
    n.status = "offline";
    n.battery = batts[i];
    n.signal = sigs[i];
    n.lastSeen = 0;
    n.lastReading = {0,0,0,0,0};
    nodes[ids[i]] = n;
  }
}

// ===================== LoRa Parsing =====================
// Expected format: "T:28.4,H:72.0,S:35,R:1024"
void parseAndStore(const String &msg) {
  float t = 0, h = 0;
  int s = 0, r = 0;
  String nodeId = "NODE_01";

  // parse comma-separated key:value pairs
  int start = 0;
  while (true) {
    int colon = msg.indexOf(':', start);
    if (colon < 0) break;
    char key = msg.charAt(start);
    int end = msg.indexOf(',', colon);
    if (end < 0) end = msg.length();
    String val = msg.substring(colon + 1, end);
    float v = val.toFloat();

    if      (key == 'T') t = v;
    else if (key == 'H') h = v;
    else if (key == 'S') s = (int)v;
    else if (key == 'R') r = (int)v;

    start = end + 1;
    if (end >= (int)msg.length()) break;
  }

  // Update node data — for now assume NODE_01; extend with nodeId field later
  if (nodes.find(nodeId) == nodes.end()) {
    NodeInfo n;
    n.nodeId = nodeId;
    n.name = "Auto-registered";
    n.plot = "A";
    n.crop = "Unknown";
    n.status = "online";
    n.battery = 3;
    n.signal = 3;
    n.lastSeen = millis();
    n.lastReading = {t, h, s, r, millis()};
    nodes[nodeId] = n;
  } else {
    NodeInfo &n = nodes[nodeId];
    n.status = "online";
    n.lastSeen = millis();
    n.lastReading = {t, h, s, r, millis()};
    n.battery = max(1, n.battery);
    n.alerts.clear();

    if (s < 20) {
      n.alerts.push_back("Soil moisture below threshold (" + String(s) + "%)");
      if (n.status == "online") n.status = "warning";
    }
    if (t > 35) {
      n.alerts.push_back("Temperature elevated (" + String(t,1) + "°C)");
      if (n.status == "online") n.status = "warning";
    }
  }

  packetCount++;
  Serial.printf("[LoRa] Packet #%d | T:%.1f H:%.1f S:%d R:%d\n", packetCount, t, h, s, r);
}

// ===================== REST API Handlers ================

void sendCORS() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
}

void handleOptions() {
  sendCORS();
  server.send(200, "text/plain", "");
}

void handleApiRoot() {
  sendCORS();
  StaticJsonDocument<256> doc;
  doc["status"] = "ok";
  doc["app"]    = "FarmIT Zimbabwe LoRa Gateway v1.0";
  doc["packets_received"] = packetCount;
  doc["online_nodes"]     = 0;
  for (auto &kv : nodes) {
    if (kv.second.status == "online") doc["online_nodes"] = (int)doc["online_nodes"] + 1;
  }
  JsonArray endpoints = doc.createNestedArray("endpoints");
  endpoints.add("GET /api/readings");
  endpoints.add("GET /api/nodes");
  endpoints.add("GET /api/status");

  String out;
  serializeJson(doc, out);
  server.send(200, "application/json", out);
}

void handleApiNodes() {
  sendCORS();
  DynamicJsonDocument doc(4096);
  JsonArray arr = doc.to<JsonArray>();

  for (auto &kv : nodes) {
    NodeInfo &n = kv.second;
    JsonObject obj = arr.createNestedObject();
    obj["id"]      = n.nodeId;
    obj["name"]    = n.name;
    obj["plot"]    = n.plot;
    obj["crop"]    = n.crop;
    obj["status"]  = n.status;
    obj["battery"] = n.battery;
    obj["signal"]  = n.signal;

    unsigned long now = millis();
    bool timedOut = (now - n.lastSeen > 30000);
    if (timedOut && n.status != "offline") {
      // Update status to offline if no packet in 30s
      n.status = "offline";
      obj["status"] = "offline";
    }

    JsonObject rd = obj.createNestedObject("readings");
    rd["temperature"]    = n.lastReading.temperature;
    rd["humidity"]       = n.lastReading.humidity;
    rd["soil_moisture"]  = n.lastReading.soilMoisture;
    rd["rain_status"]    = n.lastReading.rainRaw > 2000 ? "Rain" : "Clear";
    rd["soil_ph"]        = 6.5;  // default; field nodes don't send pH yet

    if (n.alerts.size() > 0) {
      JsonArray al = obj.createNestedArray("alerts");
      for (const String &a : n.alerts) {
        JsonObject ao = al.createNestedObject();
        ao["type"]    = a.startsWith("Soil moisture") ? "warning" : "warning";
        if (a.startsWith("Temperature")) ao["type"] = "warning";
        ao["message"] = a;
      }
    }
  }

  String out;
  serializeJson(doc, out);
  server.send(200, "application/json", out);
}

void handleApiReadings() {
  sendCORS();
  DynamicJsonDocument doc(2048);
  JsonArray arr = doc.to<JsonArray>();

  for (auto &kv : nodes) {
    NodeInfo &n = kv.second;
    if (n.lastSeen == 0) continue;
    JsonObject obj = arr.createNestedObject();
    obj["thing_id"]      = n.nodeId;
    obj["temperature"]   = n.lastReading.temperature;
    obj["humidity"]      = n.lastReading.humidity;
    obj["soil_moisture"] = n.lastReading.soilMoisture;
    obj["rain_status"]   = n.lastReading.rainRaw > 2000 ? "Rain" : "Clear";
    obj["soil_ph"]       = 6.5;
    obj["created_at"]    = String(n.lastReading.timestamp);
  }

  String out;
  serializeJson(doc, out);
  server.send(200, "application/json", out);
}

void handleApiStatus() {
  sendCORS();
  StaticJsonDocument<384> doc;
  doc["packets_received"]  = packetCount;
  doc["registered_nodes"]  = nodes.size();
  int online = 0;
  for (auto &kv : nodes) {
    if (kv.second.status == "online") online++;
  }
  doc["online_nodes"] = online;
  doc["uptime_ms"]    = millis();
  doc["heap_free"]    = ESP.getFreeHeap();
  doc["heap_size"]    = ESP.getHeapSize();

  String out;
  serializeJson(doc, out);
  server.send(200, "application/json", out);
}

// ===================== SPIFFS Static File Server ========

void handleStatic() {
  sendCORS();
  String path = server.uri();
  if (path == "/") path = "/index.html";

  // SPA fallback — all non-API, non-file routes serve index.html
  if (!SPIFFS.exists(path)) {
    path = "/index.html";
  }

  File file = SPIFFS.open(path, "r");
  if (!file) {
    server.send(404, "text/plain", "Not found");
    return;
  }

  // Content type
  String contentType = "text/plain";
  if (path.endsWith(".html")) contentType = "text/html";
  else if (path.endsWith(".js"))  contentType = "application/javascript";
  else if (path.endsWith(".css")) contentType = "text/css";
  else if (path.endsWith(".json"))contentType = "application/json";
  else if (path.endsWith(".svg")) contentType = "image/svg+xml";
  else if (path.endsWith(".png")) contentType = "image/png";
  else if (path.endsWith(".ico")) contentType = "image/x-icon";

  server.streamFile(file, contentType);
  file.close();
}

// ===================== Setup ============================

void setup() {
  Serial.begin(115200);
  Serial.println("\n===================================");
  Serial.println("  FarmIT LoRa Gateway Starting...");
  Serial.println("===================================");

  // --- SPIFFS ---
  if (!SPIFFS.begin(true)) {
    Serial.println("[FAIL] SPIFFS mount failed");
  } else {
    Serial.println("[OK] SPIFFS mounted");
  }

  // --- Seed default nodes ---
  seedNodes();

  // --- LoRa ---
  SPI.begin(LORA_SCK, LORA_MISO, LORA_MOSI, LORA_CS);
  LoRa.setPins(LORA_CS, LORA_RST, LORA_DIO0);

  if (!LoRa.begin(433E6)) {
    Serial.println("[FAIL] LoRa init failed!");
  } else {
    Serial.println("[OK] LoRa receiver at 433 MHz");
  }

  // --- WiFi AP ---
  WiFi.softAPConfig(AP_IP, AP_IP, AP_MASK);
  WiFi.softAP(AP_SSID, AP_PASSWORD);
  Serial.printf("[OK] WiFi AP '%s' at %s\n", AP_SSID, AP_IP.toString().c_str());

  // --- HTTP Routes ---
  server.on("/api",           HTTP_OPTIONS, handleOptions);
  server.on("/api/",          HTTP_OPTIONS, handleOptions);
  server.on("/api/readings",  HTTP_OPTIONS, handleOptions);
  server.on("/api/nodes",     HTTP_OPTIONS, handleOptions);
  server.on("/api/status",    HTTP_OPTIONS, handleOptions);

  server.on("/api",           handleApiRoot);
  server.on("/api/",          handleApiRoot);
  server.on("/api/readings",  handleApiReadings);
  server.on("/api/nodes",     handleApiNodes);
  server.on("/api/status",    handleApiStatus);

  // SPA catch-all
  server.onNotFound(handleStatic);

  server.begin();
  Serial.println("[OK] HTTP server started");
  Serial.println("===================================\n");
}

// ===================== Main Loop ========================

void loop() {
  // --- LoRa Receiver ---
  int packetSize = LoRa.parsePacket();
  if (packetSize > 0) {
    String incoming = "";
    while (LoRa.available()) {
      incoming += (char)LoRa.read();
    }
    incoming.trim();
    if (incoming.length() > 0) {
      Serial.printf("[LoRa] Received: %s\n", incoming.c_str());
      parseAndStore(incoming);
    }
  }

  // --- HTTP Server ---
  server.handleClient();

  // --- Mark offline nodes (no packet in 30s) ---
  static unsigned long lastCheck = 0;
  unsigned long now = millis();
  if (now - lastCheck > 5000) {
    lastCheck = now;
    for (auto &kv : nodes) {
      if (kv.second.lastSeen > 0 && (now - kv.second.lastSeen > 30000)) {
        if (kv.second.status != "offline") {
          kv.second.status = "offline";
          Serial.printf("[Node] %s marked offline\n", kv.second.nodeId.c_str());
        }
      }
    }
  }
}
