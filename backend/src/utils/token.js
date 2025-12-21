const crypto = require('crypto');
const { sha256Hex } = require('../middleware/deviceAuth');

function generateDeviceToken() {
  // 32 bytes -> 64 hex chars
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = sha256Hex(token);
  const tokenPrefix = token.slice(0, 6);
  const tokenLast4 = token.slice(-4);
  return { token, tokenHash, tokenPrefix, tokenLast4 };
}

module.exports = { generateDeviceToken };
