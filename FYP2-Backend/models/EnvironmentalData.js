const mongoose = require('mongoose');
const environmentalDataSchema = new mongoose.Schema(
  {
    region: { type: mongoose.Schema.Types.ObjectId, ref: 'Region', required: true },
    date: { type: Date, required: true },
    precipitation: { type: Number, required: true, min: 0 },
    temperature: { type: Number, required: true },
    ndvi: { type: Number, required: true, min: -1, max: 1 },
    ndsi: { type: Number, required: true, min: -1, max: 1 },
    floodPct: { type: Number, min: 0, max: 100 },            // GEE se raw flooded % (label ka raw form)
    validFrac: { type: Number, min: 0, max: 1 },             // kitne pixels valid the (badal/no-data nikal kar)
    floodRiskTarget: { type: Number, min: 0, max: 100 },     // floodPct ko 0-100 par scale kiya hua (training target)
    source: { type: String, default: 'sample' },
    dataVersion: { type: String, default: 'v1' },
  },
  { timestamps: true }
);
environmentalDataSchema.index({ region: 1, date: 1 }, { unique: true });
module.exports = mongoose.model('EnvironmentalData', environmentalDataSchema);
