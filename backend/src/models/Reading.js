const mongoose = require('mongoose');

const ReadingSchema = new mongoose.Schema(
  {
    deviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', required: true, index: true },
    at: { type: Date, required: true, index: true },

    temperature: { type: Number, required: true },
    humidity: { type: Number, required: true }
  },
  { timestamps: true }
);

// Most common query pattern: device + time-range
ReadingSchema.index({ deviceId: 1, at: 1 });

module.exports = mongoose.model('Reading', ReadingSchema);
