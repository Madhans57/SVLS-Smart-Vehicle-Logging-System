const axios = require('axios');

const BASE_URL = "https://bertram-balding-inappositely.ngrok-free.dev";
 // Update with your current ngrok URL
const VEHICLE = {
  uid: "TEST456",
  reg: "TN77CC7777"
};


const locations = [
  "North Entry Gate",
  "Parking Level B1",
  "Internal Junction 4",
  "Main Office Block",
  "Security Checkpoint Charlie",
  "West Exit Terminal"
];

const generateLogs = async () => {
  console.log(`Starting log generation for ${VEHICLE.reg}...`);

  for (let i = 0; i < locations.length; i++) {
    // Generates timestamps starting from 2 hours ago, in 15-minute increments
    const logTime = new Date(Date.now() - (locations.length - i) * 15 * 60000);
    
   const payload = {
  uid: VEHICLE.uid,
  checkpoint: locations[i],
  timestamp: logTime.toISOString().slice(0, 19).replace('T', ' ')
};


    try {
      const response = await axios.post(`${BASE_URL}/log`, payload, {
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      console.log(`[SUCCESS] Logged at ${locations[i]} for ${logTime.toLocaleTimeString()}`);
    } catch (error) {
      console.error(`[ERROR] Failed at ${locations[i]}:`, error.message);
    }
  }

  console.log("Log generation complete. Check your dashboard!");
};

generateLogs();