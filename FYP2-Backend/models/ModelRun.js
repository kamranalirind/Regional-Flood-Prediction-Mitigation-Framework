const mongoose = require('mongoose');

const modelRunSchema = new mongoose.Schema(
  {
    batchId: { type: String, required: true, index: true }, // ek training run ke 4 models ka common id
    modelName: {
      type: String,
      required: true,
      enum: ['Linear Regression', 'Decision Tree', 'SVR', 'Random Forest'],
    },
    metrics: {
      mae: { type: Number, required: true },
      rmse: { type: Number, required: true },
      r2: { type: Number, required: true },
    },
    parameters: { type: mongoose.Schema.Types.Mixed, default: {} },
    featureImportance: { type: mongoose.Schema.Types.Mixed, default: {} },
    dataVersion: { type: String, default: 'v1' },
    trainSize: { type: Number },
    testSize: { type: Number },
    splitDate: { type: String },
    isBest: { type: Boolean, default: false },
    trainedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ModelRun', modelRunSchema);
