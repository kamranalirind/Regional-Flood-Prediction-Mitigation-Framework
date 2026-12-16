const ModelRun = require('../models/ModelRun');
const asyncHandler = require('../utils/asyncHandler');
const { trainModels } = require('../services/mlService');

const shape = (m) => ({
  id: m._id,
  modelName: m.modelName,
  metrics: m.metrics,
  r2Percent: Math.max(0, Number((m.metrics.r2 * 100).toFixed(1))),
  featureImportance: m.featureImportance,
  parameters: m.parameters,
  isBest: m.isBest,
  trainSize: m.trainSize,
  testSize: m.testSize,
  splitDate: m.splitDate,
  dataVersion: m.dataVersion,
  trainedAt: m.createdAt,
});

// GET /api/models  -> sab se naye training run ke 4 models
exports.listModels = asyncHandler(async (req, res) => {
  const latest = await ModelRun.findOne().sort({ createdAt: -1 }).lean();
  if (!latest) return res.json({ success: true, trained: false, models: [] });
  const runs = await ModelRun.find({ batchId: latest.batchId }).lean();
  res.json({ success: true, trained: true, models: runs.map(shape) });
});

// POST /api/models/train   (sirf admin)
exports.train = asyncHandler(async (req, res) => {
  const result = await trainModels(req.user._id);
  res.status(201).json({
    success: true,
    best: result.best,
    trainSize: result.trainSize,
    testSize: result.testSize,
    splitDate: result.splitDate,
    usedSynthetic: result.usedSynthetic,
    dataVersion: result.dataVersion,
    models: result.models.map(shape),
  });
});
