const express = require('express');
const { z } = require('zod');
const Device = require('../models/Device');
const Reading = require('../models/Reading');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.get('/devices', async (req, res) => {
  const devices = await Device.find({ isActive: true })
    .select('_id name location lastSeenAt lastReading updatedAt')
    .sort({ name: 1 })
    .lean();

  res.json({ devices });
});

router.get('/latest', validate(z.object({
  query: z.object({ deviceId: z.string().min(1) })
})), async (req, res) => {
  const { deviceId } = req.validated.query;

  const latest = await Reading.findOne({ deviceId })
    .sort({ at: -1 })
    .select('at temperature humidity deviceId')
    .lean();

  res.json({ latest });
});

router.get('/summary', validate(z.object({
  query: z.object({
    deviceId: z.string().min(1),
    from: z.string().optional(),
    to: z.string().optional()
  })
})), async (req, res) => {
  const { deviceId, from, to } = req.validated.query;

  const match = { deviceId };
  if (from || to) {
    match.at = {};
    if (from) match.at.$gte = new Date(from);
    if (to) match.at.$lte = new Date(to);
  }

  const [stats] = await Reading.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$deviceId',
        count: { $sum: 1 },
        tAvg: { $avg: '$temperature' },
        tMin: { $min: '$temperature' },
        tMax: { $max: '$temperature' },
        hAvg: { $avg: '$humidity' },
        hMin: { $min: '$humidity' },
        hMax: { $max: '$humidity' },
        firstAt: { $min: '$at' },
        lastAt: { $max: '$at' }
      }
    }
  ]);

  res.json({ stats: stats || null });
});

router.get('/readings', validate(z.object({
  query: z.object({
    deviceId: z.string().min(1),
    from: z.string().optional(),
    to: z.string().optional(),
    bucket: z.enum(['raw', 'hour', 'day']).optional(),
    limit: z.string().optional()
  })
})), async (req, res) => {
  const { deviceId, from, to } = req.validated.query;
  const bucket = req.validated.query.bucket || 'raw';
  const limit = Math.min(parseInt(req.validated.query.limit || '2000', 10), 10000);

  const match = { deviceId };
  if (from || to) {
    match.at = {};
    if (from) match.at.$gte = new Date(from);
    if (to) match.at.$lte = new Date(to);
  }

  if (bucket === 'raw') {
    const readings = await Reading.find(match)
      .sort({ at: 1 })
      .limit(limit)
      .select('at temperature humidity deviceId')
      .lean();
    return res.json({ bucket, readings });
  }

  const unit = bucket === 'hour' ? 'hour' : 'day';

  // MongoDB 5+ supports $dateTrunc. If your Mongo is older, replace with $dateToString.
  const readings = await Reading.aggregate([
    { $match: match },
    {
      $group: {
        _id: { $dateTrunc: { date: '$at', unit } },
        at: { $first: { $dateTrunc: { date: '$at', unit } } },
        temperature: { $avg: '$temperature' },
        humidity: { $avg: '$humidity' },
        count: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } },
    { $limit: limit }
  ]);

  return res.json({ bucket, readings });
});

module.exports = router;
