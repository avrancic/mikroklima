const crypto = require('crypto');
const Device = require('../models/Device');

function sha256Hex(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

async function requireDeviceToken(req, res, next) {
  const token = req.header('X-Device-Token');
  if (!token) return res.status(401).json({ error: 'Nedostaje X-Device-Token' });

  const tokenHash = sha256Hex(token);
  const device = await Device.findOne({ tokenHash, isActive: true });
  if (!device) return res.status(401).json({ error: 'Nevažeći token uređaja' });

  req.device = device;
  next();
}

module.exports = { requireDeviceToken, sha256Hex };
