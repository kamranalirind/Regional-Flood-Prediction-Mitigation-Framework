const mongoose = require('mongoose');

const environmentalDataSchema = new mongoose.Schema(
  {
    region: { type: mongoose.Schema.Types.ObjectId, ref: 'Region', required: true },
    date: { type: Date, required: true },
    precipitation: { type: Number, required: true, min: 0 }, // mm
    temperature: { type: Number, required: true },           // °C
    ndvi: { type: Number, required: true, min: -1, max: 1 },
    ndsi: { type: Number, required: true, min: -1, max: 1 },
    floodRiskTarget: { type: Number, min: 0, max: 100 },     // training target (0-100)
    source: { type: String, default: 'sample' },             // sample / GEE / CHIRPS etc.
    dataVersion: { type: String, default: 'v1' },
  },
  { timestamps: true }
);

// ek region ki ek date ka ek hi record
environmentalDataSchema.index({ region: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('EnvironmentalData', environmentalDataSchema);