const API_URL = "https://simply-genuine-llama.ngrok-free.app";

async function runTests() {
  console.log("🚀 Starting API Tests...\n");

  try {
    // 1. Test Registration
    console.log("--- Testing /register ---");
    const regRes = await fetch(`${API_URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uid: "ABC12345",
        registration_number: "TN01AB1234",
        owner_name: "John Doe",
        vehicle_type: "Sedan",
        color: "Blue"
      })
    });
    console.log("Register Response:", await regRes.json());

    // 2. Test Logging
    console.log("\n--- Testing /log ---");
    const logRes = await fetch(`${API_URL}/log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uid: "ABC12345",
        location: "Main Gate",
        timestamp: new Date().toISOString().slice(0, 19).replace('T', ' ')
      })
    });
    console.log("Log Response:", await logRes.json());

    // 3. Test Fetching Logs by Reg Number
    console.log("\n--- Testing /logs/by-reg/KA-01-MJ-1234 ---");
    const getLogs = await fetch(`${API_URL}/logs/by-reg/KA-01-MJ-1234`);
    const logsData = await getLogs.json();
    console.log("Fetched Logs:", logsData);

    // 4. Test Fetching Clips (Requires files in /mnt/CCTV/)
    console.log("\n--- Testing /clips/by-reg/TN01AB1234 ---");
    const getClips = await fetch(`${API_URL}/clips/by-reg/TN01AB1234`);
    const clipsData = await getClips.json();
    console.log("Fetched Clips:", clipsData);

  } catch (error) {
    console.error("❌ Test failed:", error.message);
  }
}

runTests();