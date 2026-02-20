const crypto = require("crypto");

module.exports = function verifyLogIntegrity(log, previousLog) {

  // Genesis record → always valid
  if (!previousLog) return true;

  // Check chain linking first
  if (log.previous_hash !== previousLog.current_hash) {
    return false;
  }

  // Recalculate hash exactly same way it was created
  const recalculatedHash = crypto
    .createHash("sha256")
    .update(
      log.previous_hash +
      log.uid +
      log.checkpoint +
      log.timestamp
    )
    .digest("hex");

  return recalculatedHash === log.current_hash;
};
