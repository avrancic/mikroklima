const express = require('express');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');

const Reading = require('../models/Reading');
const Device = require('../models/Device');
const { validate } = require('../middleware/validate');
const { requireDeviceToken } = require('../middleware/deviceAuth');

const router = express.Router();

// basic protection: keep this reasonable for IoT devices (per IP)
const ingestLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 240, // up to 4 req/sec per IP
  standardHeaders: true,
  legacyHeaders: false
});

router.post('/ingest', ingestLimiter, requireDeviceToken, validate(z.object({
  body: z.object({
    temperature: z.number().finite(),
    humidity: z.number().finite(),
    at: z.string().optional() // ISO timestamp optional; if missing server uses now
  })
})), async (req, res) => {
  const device = req.device;
  const { temperature, humidity, at } = req.validated.body;

  const when = at ? new Date(at) : new Date();
  if (Number.isNaN(when.getTime())) return res.status(400).json({ error: 'Neispravan vremenski zapis (at)' });

  const reading = await Reading.create({
    deviceId: device._id,
    at: when,
    temperature,
    humidity
  });

  await Device.updateOne(
    { _id: device._id },
    {
      $set: {
        lastSeenAt: when,
        lastReading: { temperature, humidity, at: when }
      }
    }
  );

  res.status(201).json({ ok: true, id: reading._id });
});

module.exports = router;
