/*
TO EXPOSE THE SERVER TO PUBLIC :
ngrok http --domain=bertram-balding-inappositely.ngrok-free.dev 3000
*/

const ngrok = require("@ngrok/ngrok");
const express = require("express");
const mysql = require("mysql2");
const bodyParser = require("body-parser");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const { getCheckpointChain } = require("./blockchain/blockchain");
const verifyLogIntegrity = require("./blockchain/verify");

const app = express();
app.use(cors());
app.use(bodyParser.json());

/* =====================================================
   CONFIG
===================================================== */

const CLIP_DIR = "/mnt/storage/CCTV/";

/* =====================================================
   DATABASE
===================================================== */

const db = mysql.createConnection({
  host: "localhost",
  user: "admin",
  password: "2004",
  database: "VehiLogger"
});

db.connect(err => {
  if (err) {
    console.error("DATABASE ERROR:", err);
  } else {
    console.log("Connected to MySQL database.");

    // Rebuild in-memory blockchain state from DB on startup
    db.query(
      "SELECT * FROM logs ORDER BY checkpoint, timestamp ASC",
      (err, logs) => {
        if (err) {
          console.error("Failed to restore blockchain state:", err);
          return;
        }
        if (logs.length === 0) {
          console.log("No existing logs — starting fresh blockchain.");
          return;
        }
        const crypto = require("crypto");

        // mysql2 returns datetime columns as Date objects.
        // The hash was originally created with "YYYY-MM-DD HH:MM:SS" string from ESP32.
        // We must convert back to that format so calculateHash() stays consistent.
        const pad = n => String(n).padStart(2, "0");
        const toTimestampString = (ts) => {
          if (ts instanceof Date) {
            return `${ts.getFullYear()}-${pad(ts.getMonth() + 1)}-${pad(ts.getDate())} ` +
              `${pad(ts.getHours())}:${pad(ts.getMinutes())}:${pad(ts.getSeconds())}`;
          }
          return String(ts);
        };

        logs.forEach(log => {
          const chain = getCheckpointChain(log.checkpoint);
          const tsString = toTimestampString(log.timestamp);
          chain.chain.push({
            uid: log.uid,
            checkpoint: log.checkpoint,
            timestamp: tsString,
            previousHash: log.previous_hash,
            hash: log.current_hash,
            calculateHash: function () {
              return crypto
                .createHash("sha256")
                .update(this.previousHash + this.uid + this.checkpoint + this.timestamp)
                .digest("hex");
            }
          });
        });
        console.log(`Blockchain state restored: ${logs.length} log(s) ✅`);
      }
    );
  }
});


/* =====================================================
   VIDEO CLIPS
===================================================== */

app.get("/clips/by-reg/:regNumber", (req, res) => {

  const regNumber = req.params.regNumber;

  fs.readdir(CLIP_DIR, (err, files) => {

    if (err)
      return res.status(500).json({ error: "Failed to read clips directory" });

    const host = `${req.protocol}://${req.get("host")}`;

    const matches = files
      .filter(f => f.startsWith(regNumber) && f.endsWith(".mp4"))
      .map(f => {
        const parts = f.split("_");
        const timestamp = `${parts[1]} ${parts[2].replace(".mp4", "")}`;
        return {
          filename: f,
          url: `${host}/clips/${f}`,
          timestamp
        };
      });

    res.json(matches);
  });
});

app.get("/clips/:filename", (req, res) => {

  const filePath = path.join(CLIP_DIR, req.params.filename);

  if (!fs.existsSync(filePath))
    return res.status(404).json({ error: "Clip not found" });

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "video/mp4");
  res.sendFile(filePath);
});

/* =====================================================
   REGISTER VEHICLE
===================================================== */

app.post("/register", (req, res) => {

  const { uid, registration_number, owner_name, vehicle_type } = req.body;

  const query = `
    INSERT INTO vehicles (uid, reg_number, owner_name, vehicle_type)
    VALUES (?, ?, ?, ?)
  `;

  db.query(
    query,
    [uid, registration_number, owner_name, vehicle_type],
    (err) => {
      if (err) return res.status(500).json({ error: err });
      res.json({ message: "Vehicle registered successfully." });
    }
  );
});

/* =====================================================
   RFID LOGGING + BLOCKCHAIN (CORE SYSTEM)
===================================================== */

app.post("/log", (req, res) => {

  const { uid, checkpoint, timestamp } = req.body;

  console.log("\n================ RFID SCAN ================");
  console.log("UID        :", uid);
  console.log("Checkpoint :", checkpoint);
  console.log("Time       :", timestamp);
  console.log("==========================================\n");


  // Get checkpoint blockchain
  const chain = getCheckpointChain(checkpoint);

  const { block, integrity } = chain.addBlock({
    uid,
    checkpoint,
    timestamp
  });

  // Store in database
  const query = `
INSERT INTO logs (uid, checkpoint, timestamp, previous_hash, current_hash)
VALUES (?, ?, ?, ?, ?)
`;

  db.query(
    query,
    [uid, checkpoint, timestamp, block.previousHash, block.hash],
    (err) => {
      if (err) {
        console.error("Database insert error:", err);
        return res.status(500).json({ error: "Database error" });
      }

      res.json({
        message: "Log added with blockchain security",
        blockHash: block.hash,
        integrity
      });
      console.log("BLOCK HASH :", block.hash);
      console.log("CHAIN STATUS :", integrity);
      console.log("------------------------------------------");

    }
  );

});

/* =====================================================
   FETCH LOGS
===================================================== */

// GET ALL LOGS (NO FILTER)
app.get("/logs", (req, res) => {

  db.query(
    "SELECT * FROM logs ORDER BY checkpoint, timestamp ASC",
    (err, results) => {

      if (err) return res.status(500).json({ error: err });

      let lastBlockByCheckpoint = {};

      const verified = results.map(log => {

        const checkpoint = log.checkpoint;
        const previousLog = lastBlockByCheckpoint[checkpoint] || null;

        const valid = verifyLogIntegrity(log, previousLog);

        lastBlockByCheckpoint[checkpoint] = log;

        return {
          ...log,
          integrity: valid ? "VALID" : "TAMPERED"
        };
      });

      res.json(verified.reverse()); // newest first
    }
  );


});
app.get("/logs/by-reg/:regNumber", (req, res) => {

  const query = `
    SELECT logs.*
    FROM logs
    JOIN vehicles ON logs.uid = vehicles.uid
    WHERE vehicles.reg_number = ?
    ORDER BY logs.checkpoint, logs.timestamp ASC
  `;

  db.query(query, [req.params.regNumber], (err, results) => {
    if (err) return res.status(500).json({ error: err });

    let lastBlockByCheckpoint = {};

    const verified = results.map(log => {
      const checkpoint = log.checkpoint;
      const previousLog = lastBlockByCheckpoint[checkpoint] || null;
      const valid = verifyLogIntegrity(log, previousLog);
      lastBlockByCheckpoint[checkpoint] = log;
      return {
        ...log,
        integrity: valid ? "VALID" : "TAMPERED"
      };
    });

    res.json(verified.reverse()); // newest first
  });
});
app.get("/logs/:uid", (req, res) => {

  db.query(
    "SELECT * FROM logs WHERE uid=? ORDER BY timestamp DESC",
    [req.params.uid],
    (err, results) => {
      if (err) return res.status(500).json({ error: err });
      res.json(results);
    }
  );
});



/* =====================================================
   VEHICLE STATUS
===================================================== */

app.post("/flag-stolen", (req, res) => {

  db.query(
    "UPDATE vehicles SET stolen=1 WHERE reg_number=?",
    [req.body.regNumber],
    () => res.json({ message: "Vehicle flagged" })
  );
});

app.post("/unflag-vehicle", (req, res) => {

  db.query(
    "UPDATE vehicles SET stolen=0 WHERE reg_number=?",
    [req.body.regNumber],
    () => res.json({ message: "Vehicle unflagged" })
  );
});

app.get("/vehicle-status/:regNumber", (req, res) => {

  db.query(
    "SELECT stolen FROM vehicles WHERE reg_number=?",
    [req.params.regNumber],
    (err, results) => {

      if (err) return res.status(500).json({ error: err });
      if (results.length === 0)
        return res.status(404).json({ error: "Not found" });

      res.json({ stolen: results[0].stolen });
    }
  );
});

/* =====================================================
   VERIFY BLOCKCHAIN INTEGRITY
===================================================== */
app.get("/verify/logs", (req, res) => {

  const query = `
    SELECT *
    FROM logs
    ORDER BY checkpoint, timestamp ASC
  `;

  db.query(query, (err, results) => {

    if (err) return res.status(500).json({ error: "Database error" });

    const verifyLogIntegrity = require("./blockchain/verify");

    let lastBlockByCheckpoint = {};

    const verified = results.map(log => {

      const checkpoint = log.checkpoint;

      const previousLog = lastBlockByCheckpoint[checkpoint] || null;

      const valid = verifyLogIntegrity(log, previousLog);

      lastBlockByCheckpoint[checkpoint] = log;

      return {
        ...log,
        integrity: valid ? "VALID" : "TAMPERED"
      };
    });
    const tampered = verified.filter(v => v.integrity === "TAMPERED").length;

    console.log("\n=========== BLOCKCHAIN VERIFICATION ===========");
    console.log("Total logs :", verified.length);
    console.log("Tampered   :", tampered);
    console.log("Status     :", tampered === 0 ? "SECURE" : "TAMPERED");
    console.log("===============================================\n");


    res.json({
      blockchainStatus: tampered === 0 ? "SECURE" : "TAMPERED",
      totalLogs: verified.length,
      tamperedLogs: tampered,
      logs: verified
    });


  });

});

/* =====================================================
   START SERVER + NGROK
===================================================== */

const PORT = 3000;

app.listen(PORT, async () => {

  console.log(`Server running on http://localhost:${PORT}`);

  try {
    const listener = await ngrok.connect({
      addr: PORT,
      authtoken: "39klJsVkmIfr2T9W8BEoguWErRH_6H9MwpgepxjM7UGp6AinK",
      domain: "bertram-balding-inappositely.ngrok-free.dev"
    });

    console.log("ESP32 PUBLIC URL:", listener.url());

  } catch (err) {
    console.error("Ngrok failed:", err);
  }

});
