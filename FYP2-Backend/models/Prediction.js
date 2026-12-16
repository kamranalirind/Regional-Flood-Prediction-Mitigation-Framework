const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    region: { type: mongoose.Schema.Types.ObjectId, ref: 'Region' },
    inputs: {
      precipitation: { type: Number, required: true },
      temperature: { type: Number, required: true },
      ndvi: { type: Number, required: true },
      ndsi: { type: Number, required: true },
    },
    riskIndex: { type: Number, required: true, min: 0, max: 100 },
    riskLevel: { type: String, required: true, enum: ['Low', 'Moderate', 'High'] },
    modelName: { type: String, default: 'Formula (temporary)' },
    modelRun: { type: mongoose.Schema.Types.ObjectId, ref: 'ModelRun' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Prediction', predictionSchema);