const { getCheckpointChain } = require("./blockchain");

/*
   Use ONE main chain for entire SVLS system
   You can change name if needed
*/
const svlsChain = getCheckpointChain("SVLS_MAIN");

/* =========================================
   ADD VEHICLE LOG TO BLOCKCHAIN
========================================= */
function addVehicleLogToBlockchain(logData) {

  const result = svlsChain.addBlock(logData);

  return {
    blockIndex: result.block.index,
    blockHash: result.block.hash,
    previousHash: result.block.previousHash,
    integrity: result.integrity
  };
}

/* =========================================
   VERIFY BLOCKCHAIN
========================================= */
function verifyBlockchain() {
  return svlsChain.isChainValid();
}

/* =========================================
   GET FULL CHAIN (for /logs API)
========================================= */
function getAllBlocks() {
  return svlsChain.chain;
}

module.exports = {
  addVehicleLogToBlockchain,
  verifyBlockchain,
  getAllBlocks
};
