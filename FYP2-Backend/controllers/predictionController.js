const Prediction = require('../models/Prediction');
const Region = require('../models/Region');
const ModelRun = require('../models/ModelRun');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { getThresholds, riskLevel } = require('../utils/risk');
const { isModelReady, predictBatch } = require('../services/mlService');
const { raiseAlert } = require('../services/alertService');
const { toCsv } = require('../utils/csv');

// POST /api/predictions
exports.create = asyncHandler(async (req, res) => {
  if (!isModelReady()) {
    throw httpError(503, 'ML model abhi train nahi hua. Admin "Retrain models" chalaye ya terminal mein "npm run train" chalayen.');
  }

  const inputs = {
    precipitation: Number(req.body.precipitation),
    temperature: Number(req.body.temperature),
    ndvi: Number(req.body.ndvi),
    ndsi: Number(req.body.ndsi),
  };

  const { predictions, model } = await predictBatch([inputs]);
  const riskIndex = Number(predictions[0].toFixed(1));
  const th = await getThresholds(req.user._id);
  const level = riskLevel(riskIndex, th);

  const bestRun = await ModelRun.findOne({ isBest: true }).sort({ createdAt: -1 }).lean();
  const region = req.body.regionId ? await Region.findById(req.body.regionId) : null;

  const prediction = await Prediction.create({
    user: req.user._id,
    region: region ? region._id : undefined,
    inputs,
    riskIndex,
    riskLevel: level,
    modelName: model,
    modelRun: bestRun ? bestRun._id : undefined,
  });

  let alert = null;
  if (region && th.alertsEnabled && level !== 'Low') {
    alert = await raiseAlert({
      regionId: region._id,
      level,
      riskIndex,
      message: `${level} flood risk index ${riskIndex} predicted for ${region.name} (manual prediction)`,
      predictionId: prediction._id,
    });
  }

  res.status(201).json({
    success: true,
    prediction: {
      id: prediction._id,
      riskIndex,
      riskLevel: level,
      inputs,
      region: region ? region.name : null,
      createdAt: prediction.createdAt,
    },
    model: {
      name: model,
      metrics: bestRun ? bestRun.metrics : null,
      featureImportance: bestRun ? bestRun.featureImportance : {},
    },
    thresholds: th,
    alertCreated: !!alert,
  });
});

// GET /api/predictions   (admin sab dekhe, baaki sirf apni)
exports.list = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { user: req.user._id };
  const items = await Prediction.find(filter)
    .populate('region', 'name')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ success: true, predictions: items });
});

// GET /api/predictions/export  (CSV)
exports.exportCsv = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { user: req.user._id };
  const items = await Prediction.find(filter).populate('region', 'name').sort({ createdAt: -1 }).lean();
  const rows = items.map((p) => ({
    createdAt: p.createdAt,
    region: p.region ? p.region.name : '',
    precipitation: p.inputs.precipitation,
    temperature: p.inputs.temperature,
    ndvi: p.inputs.ndvi,
    ndsi: p.inputs.ndsi,
    riskIndex: p.riskIndex,
    riskLevel: p.riskLevel,
    model: p.modelName,
  }));
  res.header('Content-Type', 'text/csv');
  res.attachment('predictions.csv');
  res.send(
    toCsv(rows, ['createdAt', 'region', 'precipitation', 'temperature', 'ndvi', 'ndsi', 'riskIndex', 'riskLevel', 'model'])
  );
});
