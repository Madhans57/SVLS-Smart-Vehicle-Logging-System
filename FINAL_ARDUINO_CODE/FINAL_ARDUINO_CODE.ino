#include <WiFi.h>
#include <HTTPClient.h>
#include <time.h>
#include <SPI.h>
#include <MFRC522.h>

// ================= WIFI =================
const char* ssid = "Maddy";
const char* password = "Maddy143";

// ================= SERVER =================
const char* serverUrl = "https://bertram-balding-inappositely.ngrok-free.dev/log";

// ================= RFID PINS =================
#define SS_PIN_1 5
#define RST_PIN_1 22

#define SS_PIN_2 4
#define RST_PIN_2 21

#define SCK_PIN 18
#define MISO_PIN 19
#define MOSI_PIN 23

MFRC522 rfid1(SS_PIN_1, RST_PIN_1);
MFRC522 rfid2(SS_PIN_2, RST_PIN_2);

// ================= TIME =================
String getTimestamp() {
  struct tm timeinfo;
  if (!getLocalTime(&timeinfo)) return "1970-01-01 00:00:00";
  char buf[25];
  strftime(buf, sizeof(buf), "%Y-%m-%d %H:%M:%S", &timeinfo);
  return String(buf);
}

// ================= WIFI =================
void connectWiFi() {
  WiFi.begin(ssid, password);
  Serial.print("Connecting WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi Connected");
}

// ================= TAG IDENTIFICATION =================
String identifyTag(String uid) {

  if (uid == "A1B2C3D4") return "CAR_1";
  if (uid == "11223344") return "CAR_2";
  if (uid == "9F3A21BC") return "AMBULANCE";

  return "UNKNOWN";
}

// ================= SERVER SEND =================
void sendToServer(String uid, String vehicle, String checkpoint) {

  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin(serverUrl);
  http.addHeader("Content-Type", "application/json");

  String json = "{";
  json += "\"uid\":\"" + uid + "\",";
  json += "\"vehicle\":\"" + vehicle + "\",";
  json += "\"checkpoint\":\"" + checkpoint + "\",";
  json += "\"timestamp\":\"" + getTimestamp() + "\"";
  json += "}";

  int code = http.POST(json);

  Serial.println("------ DATA SENT ------");
  Serial.println("UID: " + uid);
  Serial.println("Vehicle: " + vehicle);
  Serial.println("Checkpoint: " + checkpoint);
  Serial.println("HTTP Response: " + String(code));
  Serial.println("-----------------------");

  http.end();
}

// ================= READ UID =================
String readUID(MFRC522 &rfid) {

  if (!rfid.PICC_IsNewCardPresent()) return "";
  if (!rfid.PICC_ReadCardSerial()) return "";

  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();

  return uid;
}

// ================= SELECT RFID =================
void selectReader(int reader) {

  digitalWrite(SS_PIN_1, HIGH);
  digitalWrite(SS_PIN_2, HIGH);

  if (reader == 1) digitalWrite(SS_PIN_1, LOW);
  if (reader == 2) digitalWrite(SS_PIN_2, LOW);

  delay(50);
}

// ================= SETUP =================
void setup() {

  Serial.begin(115200);

  connectWiFi();
  configTime(19800, 0, "pool.ntp.org");

  SPI.begin(SCK_PIN, MISO_PIN, MOSI_PIN);

  pinMode(SS_PIN_1, OUTPUT);
  pinMode(SS_PIN_2, OUTPUT);

  digitalWrite(SS_PIN_1, HIGH);
  digitalWrite(SS_PIN_2, HIGH);

  selectReader(1);
  rfid1.PCD_Init();

  selectReader(2);
  rfid2.PCD_Init();

  Serial.println("Dual RFID System Ready");
}

// ================= LOOP =================
void loop() {

  // ===== CHECKPOINT 1 =====
  selectReader(1);
  String uid1 = readUID(rfid1);

  if (uid1 != "") {
    String vehicle1 = identifyTag(uid1);
    Serial.println("Checkpoint 1 Tag Detected");
    sendToServer(uid1, vehicle1, "CHECKPOINT_1");
    delay(1500);
  }

  // ===== CHECKPOINT 2 =====
  selectReader(2);
  String uid2 = readUID(rfid2);

  if (uid2 != "") {
    String vehicle2 = identifyTag(uid2);
    Serial.println("Checkpoint 2 Tag Detected");
    sendToServer(uid2, vehicle2, "CHECKPOINT_2");
    delay(1500);
  }
}
