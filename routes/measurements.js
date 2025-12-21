const express = require("express");
const Measurement = require("../models/Measurement");
const apiKeyAuth = require("../middleware/apiKeyAuth");

const router = express.Router();

// POST /api/measurements  (poziva ga Python skripta na Raspberry Pi-ju)
router.get("/", async (req, res) => {
  try {
    const { from, to } = req.query;

    const MAX_RANGE_DAYS = 30;
    const DAY_MS = 24 * 60 * 60 * 1000;
    const MAX_RANGE_MS = MAX_RANGE_DAYS * DAY_MS;

    let fromDate = null;
    let toDate = null;

    // 1) Nema from / to -> zadnjih 30 dana
    if (!from && !to) {
      toDate = new Date();
      fromDate = new Date(toDate.getTime() - MAX_RANGE_MS);
    }

    // 2) Imamo BOTH from i to -> mora biti <= 30 dana
    if (from && to) {
      fromDate = new Date(from);
      toDate = new Date(to);

      if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
        return res
          .status(400)
          .json({ message: "Neispravan format datuma (očekuje se YYYY-MM-DD)." });
      }

      const diffMs = toDate.getTime() - fromDate.getTime();
      if (diffMs < 0) {
        return res
          .status(400)
          .json({ message: "Završni datum mora biti nakon početnog." });
      }

      if (diffMs > MAX_RANGE_MS) {
        return res
          .status(400)
          .json({ message: "Maksimalni podržani raspon je 30 dana." });
      }
    }

    // 3) Samo from -> od from do from + 30 dana
    if (from && !to) {
      fromDate = new Date(from);
      if (isNaN(fromDate.getTime())) {
        return res
          .status(400)
          .json({ message: "Neispravan format datuma (očekuje se YYYY-MM-DD)." });
      }
      toDate = new Date(fromDate.getTime() + MAX_RANGE_MS);
    }

    // 4) Samo to -> od to - 30 dana do to
    if (!from && to) {
      toDate = new Date(to);
      if (isNaN(toDate.getTime())) {
        return res
          .status(400)
          .json({ message: "Neispravan format datuma (očekuje se YYYY-MM-DD)." });
      }
      fromDate = new Date(toDate.getTime() - MAX_RANGE_MS);
    }

    const filter = {
      createdAt: {
        $gte: fromDate,
        $lte: toDate,
      },
    };

    const measurements = await Measurement.find(filter).sort({ createdAt: 1 });
    res.json(measurements);
  } catch (err) {
    console.error("Error fetching measurements:", err);
    res.status(500).json({ message: "Error fetching measurements" });
  }
});

// GET /api/measurements/latest  (zadnje mjerenje)
router.get("/latest", async (req, res) => {
  try {
    const measurement = await Measurement.findOne().sort({ createdAt: -1 });
    if (!measurement) {
      return res.status(404).json({ message: "No measurements found" });
    }
    res.json(measurement);
  } catch (err) {
    console.error("Error fetching latest measurement:", err);
    res.status(500).json({ message: "Error fetching latest measurement" });
  }
});

// GET /api/measurements?from=2024-01-01&to=2024-01-31 (povijest)
router.get("/", async (req, res) => {
  try {
    const { from, to } = req.query;
    const filter = {};

    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(to);
    }

    const measurements = await Measurement.find(filter).sort({ createdAt: 1 });
    res.json(measurements);
  } catch (err) {
    console.error("Error fetching measurements:", err);
    res.status(500).json({ message: "Error fetching measurements" });
  }
});

// POST /api/measurements/seed  (napuni bazu lažnim podacima za testiranje)
router.post("/seed", async (req, res) => {
  try {
    // Parametri za generiranje (mogu doći iz body-ja, s default vrijednostima)
    const days = Number(req.body?.days) || 2;           // koliko dana unatrag
    const stepMinutes = Number(req.body?.stepMinutes) || 10; // razmak između mjerenja u minutama

    const baseTemp = Number(req.body?.baseTemp) || 22;  // prosječna temp
    const baseHum = Number(req.body?.baseHum) || 45;    // prosječna vlaga
    const tempNoise = Number(req.body?.tempNoise) || 2; // +- raspon oko prosjeka
    const humNoise = Number(req.body?.humNoise) || 10;

    const clear = req.body?.clear === true || req.body?.clear === "true";

    if (clear) {
      await Measurement.deleteMany({});
    }

    const now = new Date();
    const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    const docs = [];
    for (
      let t = start.getTime();
      t <= now.getTime();
      t += stepMinutes * 60 * 1000
    ) {
      const temp =
        baseTemp +
        (Math.random() - 0.5) * 2 * tempNoise; // npr. 22 ± 2 °C
      const hum =
        baseHum +
        (Math.random() - 0.5) * 2 * humNoise; // npr. 45 ± 10 %

      docs.push({
        temperature: Number(temp.toFixed(1)),
        humidity: Number(hum.toFixed(1)),
        createdAt: new Date(t),
      });
    }

    if (!docs.length) {
      return res.status(400).json({ message: "No data generated" });
    }

    const result = await Measurement.insertMany(docs);

    res.json({
      message: "Fake data inserted for testing.",
      inserted: result.length,
      from: start,
      to: now,
    });
  } catch (err) {
    console.error("Error seeding measurements:", err);
    res.status(500).json({ message: "Error seeding measurements" });
  }
});

module.exports = router;
