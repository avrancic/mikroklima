const express = require('express');
const { z } = require('zod');

const Device = require('../models/Device');
const { requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { generateDeviceToken } = require('../utils/token');

const router = express.Router();

router.use(requireAdmin);

router.get('/devices', async (req, res) => {
  const devices = await Device.find()
    .select('_id name location tokenPrefix tokenLast4 lastSeenAt lastReading isActive createdAt updatedAt')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ devices });
});

router.post('/devices', validate(z.object({
  body: z.object({
    name: z.string().min(2).max(80),
    location: z.string().max(120).optional().default('')
  })
})), async (req, res) => {
  const { name, location } = req.validated.body;

  const { token, tokenHash, tokenPrefix, tokenLast4 } = generateDeviceToken();

  const device = await Device.create({
    name,
    location,
    tokenHash,
    tokenPrefix,
    tokenLast4
  });

  // Return plaintext token once (store it somewhere safe)
  res.status(201).json({
    device: {
      _id: device._id,
      name: device.name,
      location: device.location,
      tokenPrefix,
      tokenLast4
    },
    token
  });
});

router.delete('/devices/:id', validate(z.object({
  params: z.object({ id: z.string().min(1) })
})), async (req, res) => {
  const { id } = req.validated.params;
  const device = await Device.findByIdAndDelete(id);
  if (!device) return res.status(404).json({ error: 'Uređaj nije pronađen' });
  res.json({ ok: true });
});

router.post('/devices/:id/rotate-token', validate(z.object({
  params: z.object({ id: z.string().min(1) })
})), async (req, res) => {
  const { id } = req.validated.params;
  const device = await Device.findById(id);
  if (!device) return res.status(404).json({ error: 'Uređaj nije pronađen' });

  const { token, tokenHash, tokenPrefix, tokenLast4 } = generateDeviceToken();
  device.tokenHash = tokenHash;
  device.tokenPrefix = tokenPrefix;
  device.tokenLast4 = tokenLast4;
  await device.save();

  res.json({ ok: true, token, tokenPrefix, tokenLast4 });
});

module.exports = router;
