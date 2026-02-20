const axios = require('axios');
const readline = require('readline');

const BASE_URL = 'http://localhost:3000';

// Setup readline interface for user input
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askUID() {
  return new Promise(resolve => {
    rl.question('Enter vehicle UID to fetch logs: ', answer => {
      resolve(answer.trim());
    });
  });
}

async function fetchLogs(uid) {
  try {
    const res = await axios.get(`${BASE_URL}/logs/${uid}`);
    if (res.data.length === 0) {
      console.log(`No logs found for UID: ${uid}`);
    } else {
      console.log(`Logs for UID: ${uid}`);
      res.data.forEach(log => {
        console.log(`- ID: ${log.id}, Location: ${log.location}, Timestamp: ${log.timestamp}`);
      });
    }
  } catch (err) {
    console.error('Error fetching logs:', err.response?.data || err.message);
  }
}

async function main() {
  const uid = await askUID();
  await fetchLogs(uid);
  rl.close();
}

main();
