const crypto = require("crypto");

class Block {
  constructor(uid, checkpoint, timestamp, previousHash = "") {
    this.uid = uid;
    this.checkpoint = checkpoint;
    this.timestamp = timestamp;
    this.previousHash = previousHash;
    this.hash = this.calculateHash();
  }

  calculateHash() {
    return crypto
      .createHash("sha256")
      .update(
        this.previousHash +
        this.uid +
        this.checkpoint +
        this.timestamp
      )
      .digest("hex");
  }
}

class Blockchain {
  constructor(checkpointName) {
    this.checkpointName = checkpointName;
    this.chain = [];
  }

  getLatestBlock() {
    return this.chain[this.chain.length - 1] || null;
  }

  addBlock(data) {

    const previousBlock = this.getLatestBlock();

    const previousHash = previousBlock
      ? previousBlock.hash
      : "GENESIS";

    const newBlock = new Block(
      data.uid,
      data.checkpoint,
      data.timestamp,
      previousHash
    );

    this.chain.push(newBlock);

    const integrity = this.isChainValid() ? "VALID" : "TAMPERED";

    return {
      block: newBlock,
      integrity
    };
  }

  isChainValid() {
    for (let i = 1; i < this.chain.length; i++) {

      const current = this.chain[i];
      const previous = this.chain[i - 1];

      if (current.previousHash !== previous.hash) return false;
      if (current.hash !== current.calculateHash()) return false;
    }
    return true;
  }
}

/* MULTI CHECKPOINT MANAGER */

const checkpointChains = {};

function getCheckpointChain(checkpointName) {

  if (!checkpointChains[checkpointName]) {
    console.log(`Creating blockchain for ${checkpointName}`);
    checkpointChains[checkpointName] = new Blockchain(checkpointName);
  }

  return checkpointChains[checkpointName];
}

module.exports = { getCheckpointChain };
