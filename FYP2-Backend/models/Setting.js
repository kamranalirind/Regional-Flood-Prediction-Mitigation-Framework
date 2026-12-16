const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    regionFocus: { type: String, default: 'Sindh' },
    highThreshold: { type: Number, default: 75, min: 0, max: 100 },
    moderateThreshold: { type: Number, default: 45, min: 0, max: 100 },
    alertsEnabled: { type: Boolean, default: true },
    bufferHours: { type: Number, default: 48, min: 1, max: 168 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);