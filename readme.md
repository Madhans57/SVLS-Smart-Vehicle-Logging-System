# SVLS — Smart Vehicle Logging System

A blockchain-secured, edge-cloud vehicle tracking system using ESP32 RFID readers, a Node.js backend, MySQL database, and a React forensic dashboard.

---

## System Architecture

```
[ESP32 + RFID Readers]
        │  HTTP POST /log  (uid, checkpoint, timestamp)
        ▼
[Node.js Express Server]  ←── ngrok tunnel (public HTTPS)
        │
        ├── Blockchain layer  (per-checkpoint in-memory chain)
        ├── MySQL (VehiLogger DB)
        └── Video Clips (/mnt/storage/CCTV/)
                │
                ▼
     [React Forensic Dashboard]
      Search by reg number → logs + clips + stolen status
```

---

## Project Structure

```
Final_Year_Project-main/
├── server/                  # Node.js Express backend
│   ├── index.js             # Main server + API routes
│   └── blockchain/
│       ├── blockchain.js    # Block + Blockchain classes
│       └── verify.js        # Hash integrity verifier
├── SVLS_UI/                 # React frontend (Vite)
│   └── src/
│       ├── ForensicDashboard.jsx
│       └── ForensicDashboard.css
├── FINAL_ARDUINO_CODE/
│   └── FINAL_ARDUINO_CODE.ino   # ESP32 dual RFID firmware
├── Database/
│   └── DBQueries.sql        # Table definitions
└── README.md
```

---

## Database Schema (MySQL — VehiLogger)

### `vehicles`
| Column | Type | Notes |
|---|---|---|
| id | INT AUTO_INCREMENT | Primary Key |
| uid | VARCHAR(50) | UNIQUE — RFID tag ID |
| reg_number | VARCHAR(20) | UNIQUE — e.g. TN99K7022 |
| owner_name | VARCHAR(100) | |
| vehicle_type | VARCHAR(50) | e.g. Bike, Car |
| vehicle_name | VARCHAR(100) | |
| stolen | TINYINT(1) | 0 = secure, 1 = blacklisted |
| created_at | TIMESTAMP | Auto |

### `logs`
| Column | Type | Notes |
|---|---|---|
| id | INT AUTO_INCREMENT | Primary Key |
| uid | VARCHAR(50) | FK → vehicles.uid |
| checkpoint | VARCHAR(50) | e.g. CHECKPOINT_1 |
| timestamp | DATETIME | From ESP32 NTP |
| previous_hash | VARCHAR(256) | Blockchain link |
| current_hash | VARCHAR(256) | SHA-256 of block data |
| created_at | TIMESTAMP | Auto |

---

## Setup & Running

### Prerequisites
- Node.js v18+
- MySQL running with database `VehiLogger`
- ngrok account with the static domain configured

### 1. Start MySQL
Make sure MySQL is running and the `VehiLogger` database exists with both tables created using `Database/DBQueries.sql`.

### 2. Start the Backend Server
```bash
cd server
npm install       # first time only
node index.js
```

Expected output:
```
Server running on http://localhost:3000
Connected to MySQL database.
Blockchain state restored: X log(s) ✅
ESP32 PUBLIC URL: https://bertram-balding-inappositely.ngrok-free.dev
```

> **Note:** If ngrok shows `ERR_NGROK_334`, the tunnel from a previous session is still active — the server still works. To force a fresh tunnel, kill the old node process cleanly before restarting.

### 3. Start the Frontend
```bash
cd SVLS_UI
npm install       # first time only
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### 4. Flash ESP32
Open `FINAL_ARDUINO_CODE/FINAL_ARDUINO_CODE.ino` in Arduino IDE.

Update these fields if needed:
```cpp
const char* ssid     = "YourWiFiSSID";
const char* password = "YourWiFiPassword";
const char* serverUrl = "https://bertram-balding-inappositely.ngrok-free.dev/log";
```
Flash to the ESP32. It will scan RFID tags and POST to the server automatically.

---

## API Reference

### Base URL
```
https://bertram-balding-inappositely.ngrok-free.dev
```
> All requests must include header: `ngrok-skip-browser-warning: true`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/register` | Register a new vehicle |
| POST | `/log` | Log an RFID scan (called by ESP32) |
| GET | `/logs` | All logs with blockchain integrity |
| GET | `/logs/by-reg/:regNumber` | Logs for a vehicle by reg number |
| GET | `/logs/:uid` | Logs for a vehicle by RFID UID |
| GET | `/vehicle-status/:regNumber` | Get stolen status |
| POST | `/flag-stolen` | Mark vehicle as stolen |
| POST | `/unflag-vehicle` | Clear stolen flag |
| GET | `/clips/by-reg/:regNumber` | Video clips for a vehicle |
| GET | `/verify/logs` | Full blockchain integrity audit |

### Register Vehicle
```json
POST /register
{
  "uid": "04A3C2D5C4",
  "registration_number": "TN99K7022",
  "owner_name": "Kavin Raja",
  "vehicle_type": "Bike",
  "vehicle_name": "Splendor Plus"
}
```

### Log RFID Scan (ESP32 → Server)
```json
POST /log
{
  "uid": "04A3C2D5C4",
  "checkpoint": "CHECKPOINT_1",
  "timestamp": "2026-02-20 12:00:00"
}
```

---

## Blockchain Integrity

Each RFID scan creates a block with:
- `previous_hash` — hash of the last block in that checkpoint's chain
- `current_hash` — `SHA256(previous_hash + uid + checkpoint + timestamp)`

The Forensic Dashboard shows **✔ VALID** or **✘ TAMPERED** for each log entry. A log is TAMPERED if:
- Its `current_hash` doesn't match a fresh recalculation of the block data, OR
- Its `previous_hash` doesn't match the previous block's `current_hash` (broken chain link)

> **Important:** On server restart, the in-memory blockchain chain is automatically rebuilt from the database so that new scans continue the chain correctly.

---

## Troubleshooting

| Problem | Cause | Fix |
|---|---|---|
| All scans show TAMPERED | DB has broken log entries from a previous buggy session | `TRUNCATE TABLE logs;` in MySQL, restart server |
| No data in dashboard | `logs` or `vehicles` tables empty | Insert test data (see below) |
| ngrok ERR_NGROK_334 | Tunnel already active from previous session | Ignore — tunnel still works. Or kill previous node process |
| Dashboard API calls fail | Missing `https://` in BASE_URL | Already fixed in `ForensicDashboard.jsx` |

### Insert Test Data
```sql
INSERT INTO vehicles (uid, reg_number, owner_name, vehicle_type, vehicle_name)
VALUES ('04A3C2D5C4', 'TN99K7022', 'Kavin Raja', 'Bike', 'Splendor Plus')
ON DUPLICATE KEY UPDATE reg_number = reg_number;
```
Then scan the tag physically so the server logs it with a correct blockchain hash.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Edge Hardware | ESP32 + MFRC522 RFID |
| Backend | Node.js, Express, mysql2 |
| Blockchain | Custom SHA-256 chain (per checkpoint) |
| Tunnel | ngrok (static domain) |
| Frontend | React + Vite |
| Database | MySQL |
| Video Storage | Local filesystem (`/mnt/storage/CCTV/`) |
