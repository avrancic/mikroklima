const jwt = require('jsonwebtoken');
const AppConfig = require('../models/AppConfig');

function getTokenFromAuthHeader(req) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');
  if (type === 'Bearer' && token) return token;
  return null;
}

async function requireAdmin(req, res, next) {
  try {
    const token = getTokenFromAuthHeader(req);
    if (!token) return res.status(401).json({ error: 'Nedostaje autentifikacijski token' });

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    // Invalidate tokens issued before last password change
    const cfg = await AppConfig.findOne({ key: 'auth' }).lean();
    const changedAt = cfg?.value?.passwordChangedAt ? new Date(cfg.value.passwordChangedAt) : null;
    if (changedAt && payload.iat && payload.iat * 1000 < changedAt.getTime()) {
      return res.status(401).json({ error: 'Sesija je istekla (lozinka je promijenjena)' });
    }

    req.admin = { role: 'admin' };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Nevažeći token' });
  }
}

module.exports = { requireAdmin };
