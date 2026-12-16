const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    region: { type: mongoose.Schema.Types.ObjectId, ref: 'Region', required: true },
    level: { type: String, required: true, enum: ['Low', 'Moderate', 'High'] },
    riskIndex: { type: Number, min: 0, max: 100 },
    message: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['active', 'investigating', 'resolved'],
      default: 'active',
    },
    prediction: { type: mongoose.Schema.Types.ObjectId, ref: 'Prediction' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Alert', alertSchema);