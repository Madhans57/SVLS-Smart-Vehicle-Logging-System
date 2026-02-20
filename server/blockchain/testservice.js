const {
  addVehicleLogToBlockchain,
  verifyBlockchain,
  getAllBlocks
} = require("./blockchainservice");

const log1 = {
  vehicleNumber: "TN09AB1234",
  rfidTag: "E2000017221101441890",
  junctionId: "J1",
  timestamp: new Date().toISOString()
};

const log2 = {
  vehicleNumber: "TN10CD5678",
  rfidTag: "E2000017221101449999",
  junctionId: "J2",
  timestamp: new Date().toISOString()
};

console.log("ADD LOG 1:", addVehicleLogToBlockchain(log1));
console.log("ADD LOG 2:", addVehicleLogToBlockchain(log2));

console.log("Blockchain valid?", verifyBlockchain());

console.log("FULL CHAIN:");
console.log(JSON.stringify(getAllBlocks(), null, 2));
