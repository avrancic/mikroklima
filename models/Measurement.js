const mongoose = require("mongoose");

const measurementSchema = new mongoose.Schema({
  temperature: {
    type: Number,
    required: true,
  },
  humidity: {
    type: Number,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

// TTL index: automatski briše dokumente starije od ~2 godine
// 2 godine ≈ 2 * 365 * 24 * 60 * 60 = 63 072 000 sekundi
measurementSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 365 * 2 }
);

module.exports = mongoose.model("Measurement", measurementSchema);