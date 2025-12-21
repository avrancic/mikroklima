const express = require('express');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');

const AppConfig = require('../models/AppConfig');
const { requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false
});

router.post('/login', loginLimiter, validate(z.object({
  body: z.object({ password: z.string().min(1).max(200) })
})), async (req, res) => {
  const { password } = req.validated.body;
  const cfg = await AppConfig.findOne({ key: 'auth' });
  if (!cfg) return res.status(500).json({ error: 'Autentifikacija nije inicijalizirana' });

  const ok = await bcrypt.compare(password, cfg.value.passwordHash);
  if (!ok) return res.status(401).json({ error: 'Neispravna lozinka' });

  const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '12h' });
  res.json({ token });
});

router.get('/me', requireAdmin, async (req, res) => {
  res.json({ ok: true, role: 'admin' });
});

router.put('/password', requireAdmin, validate(z.object({
  body: z.object({
    oldPassword: z.string().min(1).max(200),
    newPassword: z.string().min(8).max(200)
  })
})), async (req, res) => {
  const { oldPassword, newPassword } = req.validated.body;
  const cfg = await AppConfig.findOne({ key: 'auth' });
  if (!cfg) return res.status(500).json({ error: 'Autentifikacija nije inicijalizirana' });

  const ok = await bcrypt.compare(oldPassword, cfg.value.passwordHash);
  if (!ok) return res.status(401).json({ error: 'Stara lozinka nije ispravna' });

  const passwordHash = await bcrypt.hash(newPassword, 12);
  cfg.value.passwordHash = passwordHash;
  cfg.value.passwordChangedAt = new Date();
  await cfg.save();

  res.json({ ok: true });
});

module.exports = router;
