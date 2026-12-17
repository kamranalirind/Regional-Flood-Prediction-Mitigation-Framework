const mongoose = require('mongoose');
const Region = require('../models/Region');
const EnvironmentalData = require('../models/EnvironmentalData');
const httpError = require('../utils/httpError');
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

// GET /api/regions/:id/indicators?month=2010-08
// Region ki satellite indicators (precipitation, temperature, NDVI, NDSI) us mahine ki, warna sab se nayi
exports.regionIndicators = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid region id');
  const { month } = req.query;

  const filter = { region: id };
  if (month) {
    if (!/^\d{4}-\d{2}$/.test(month)) throw httpError(400, 'month must be in YYYY-MM format');
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    filter.date = { $gte: start, $lt: end };
  }

  const rec = await EnvironmentalData.findOne(filter).sort({ date: -1 }).populate('region', 'name province').lean();
  if (!rec) throw httpError(404, 'No satellite data found for this region and month');

  res.json({
    success: true,
    region: rec.region.name,
    province: rec.region.province,
    date: rec.date,
    indicators: {
      precipitation: rec.precipitation,
      temperature: rec.temperature,
      ndvi: rec.ndvi,
      ndsi: rec.ndsi,
    },
    observedRiskIndex: rec.floodRiskTarget ?? null,
  });
});
