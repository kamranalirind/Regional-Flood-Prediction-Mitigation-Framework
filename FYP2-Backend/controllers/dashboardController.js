const mongoose = require('mongoose');
const EnvironmentalData = require('../models/EnvironmentalData');
const Alert = require('../models/Alert');
const ModelRun = require('../models/ModelRun');
const asyncHandler = require('../utils/asyncHandler');
const { getThresholds } = require('../utils/risk');
const { latestRegionRisks } = require('../services/riskService');

const avg = (arr) =>
  arr.length ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1)) : null;

const monthLabel = (d) =>
  new Date(d).toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });

// GET /api/dashboard/summary
exports.summary = asyncHandler(async (req, res) => {
  const th = await getThresholds(req.user._id);
  const risks = await latestRegionRisks(th);
  const withRisk = risks.filter((r) => r.riskIndex !== null);

  const [activeAlerts, totalRecords, sources, bestRun] = await Promise.all([
    Alert.countDocuments({ status: { $in: ['active', 'investigating'] } }),
    EnvironmentalData.countDocuments(),
    EnvironmentalData.distinct('source'),
    ModelRun.findOne({ isBest: true }).sort({ createdAt: -1 }).lean(),
  ]);

  const top = [...withRisk].sort((a, b) => b.riskIndex - a.riskIndex)[0] || null;
  const dates = risks.map((r) => new Date(r.date).getTime());

  res.json({
    success: true,
    summary: {
      asOf: dates.length ? new Date(Math.max(...dates)) : null,
      asOfLabel: dates.length ? monthLabel(Math.max(...dates)) : null,
      riskSource: risks[0] ? risks[0].source : null,
      avgRisk: avg(withRisk.map((r) => r.riskIndex)),
      avgPrecipitation: avg(risks.map((r) => r.inputs.precipitation)),
      highestRiskRegion: top ? { name: top.name, riskIndex: top.riskIndex, riskLevel: top.riskLevel } : null,
      activeAlerts,
      totalRecords,
      sources,
      regionsCount: risks.length,
      bestModel: bestRun
        ? { name: bestRun.modelName, r2: bestRun.metrics.r2, trainedAt: bestRun.createdAt }
        : null,
    },
  });
});

// GET /api/dashboard/trends?months=24&region=<id>
exports.trends = asyncHandler(async (req, res) => {
  const months = Math.min(Math.max(Number(req.query.months) || 24, 1), 240);
  const match = {};
  if (req.query.region && mongoose.isValidObjectId(req.query.region)) {
    match.region = new mongoose.Types.ObjectId(req.query.region);
  }

  const rows = await EnvironmentalData.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$date',
        precipitation: { $avg: '$precipitation' },
        risk: { $avg: '$floodRiskTarget' },
      },
    },
    { $sort: { _id: -1 } },
    { $limit: months },
  ]);
  rows.reverse();

  res.json({
    success: true,
    trend: rows.map((r) => ({
      name: monthLabel(r._id),
      date: r._id,
      precipitation: r.precipitation === null ? null : Number(r.precipitation.toFixed(1)),
      risk: r.risk === null ? null : Number(r.risk.toFixed(1)),
    })),
  });
});
