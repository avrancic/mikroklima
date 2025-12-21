const mongoose = require('mongoose');

const DeviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    location: { type: String, default: '', trim: true, maxlength: 120 },

    // store SHA-256(token) only (never store plaintext token)
    tokenHash: { type: String, required: true, index: true },
    tokenPrefix: { type: String, required: true }, // first 6 chars for UI
    tokenLast4: { type: String, required: true },  // last 4 chars for UI

    lastSeenAt: { type: Date, default: null },
    lastReading: {
      temperature: { type: Number, default: null },
      humidity: { type: Number, default: null },
      at: { type: Date, default: null }
    },

    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Device', DeviceSchema);
