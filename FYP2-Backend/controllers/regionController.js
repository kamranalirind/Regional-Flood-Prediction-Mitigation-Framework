const Region = require('../models/Region');
const asyncHandler = require('../utils/asyncHandler');
const { getThresholds } = require('../utils/risk');
const { latestRegionRisks, dataRange } = require('../services/riskService');

// GET /api/regions
exports.listRegions = asyncHandler(async (req, res) => {
  const regions = await Region.find({ isActive: true }).sort('name').lean();
  res.json({ success: true, regions });
});

// GET /api/regions/risk?month=2010-08  (map page)
exports.regionRisks = asyncHandler(async (req, res) => {
  const th = await getThresholds(req.user._id);
  const risks = await latestRegionRisks(th, req.query.month || null);
  const range = await dataRange();
  res.json({ success: true, thresholds: th, range, month: req.query.month || null, regions: risks });
});
