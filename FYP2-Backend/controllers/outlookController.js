const Region = require('../models/Region');
const EnvironmentalData = require('../models/EnvironmentalData');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { getThresholds, riskLevel } = require('../utils/risk');
const { isModelReady, modelVersion, predictBatch } = require('../services/mlService');

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const cache = new Map(); // key: model version + month + records -> predictions

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const quantile = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
const r1 = (v) => Number(Number(v).toFixed(1));
const r3 = (v) => Number(Number(v).toFixed(3));

// GET /api/outlook?month=8
// Seasonal risk outlook for a calendar month. The trained model is applied to the typical conditions of that month
// (average of all years in the database) and to a wet (90th percentile precipitation) and a dry (10th percentile) case.
// It is NOT a weather forecast.
exports.outlook = asyncHandler(async (req, res) => {
  const month = Number(req.query.month);
  if (!Number.isInteger(month) || month < 1 || month > 12) throw httpError(400, 'month must be a number from 1 to 12');
  if (!isModelReady()) {
    throw httpError(503, 'The ML model has not been trained yet. An admin must click "Retrain models" or run "npm run train".');
  }

  const th = await getThresholds(req.user._id);
  const regions = await Region.find({ isActive: true }).sort('name').lean();
  const recs = await EnvironmentalData.find({ $expr: { $eq: [{ $month: '$date' }, month] } })
    .select('region precipitation temperature ndvi ndsi')
    .lean();

  const byRegion = new Map();
  for (const r of recs) {
    const k = String(r.region);
    if (!byRegion.has(k)) byRegion.set(k, []);
    byRegion.get(k).push(r);
  }

  const items = [];
  for (const region of regions) {
    const list = byRegion.get(String(region._id));
    if (!list || list.length < 3) continue;
    const precip = list.map((x) => x.precipitation).sort((a, b) => a - b);
    const base = {
      precipitation: mean(precip),
      temperature: mean(list.map((x) => x.temperature)),
      ndvi: mean(list.map((x) => x.ndvi)),
      ndsi: mean(list.map((x) => x.ndsi)),
    };
    items.push({
      region,
      years: list.length,
      inputs: {
        normal: base,
        wet: { ...base, precipitation: quantile(precip, 0.9) },
        dry: { ...base, precipitation: quantile(precip, 0.1) },
      },
    });
  }

  let preds;
  if (items.length) {
    const key = `${modelVersion()}|${month}|${items.map((i) => `${i.region._id}:${i.years}`).join(',')}`;
    if (cache.has(key)) {
      preds = cache.get(key);
    } else {
      const rows = items.flatMap((i) => [i.inputs.normal, i.inputs.wet, i.inputs.dry]);
      preds = (await predictBatch(rows)).predictions;
      cache.set(key, preds);
      if (cache.size > 24) cache.delete(cache.keys().next().value);
    }
  }

  const regionsOut = items.map((it, i) => {
    const sc = (n, name) => {
      const riskIndex = r1(preds[i * 3 + n]);
      const inp = it.inputs[name];
      return {
        riskIndex,
        riskLevel: riskLevel(riskIndex, th),
        inputs: { precipitation: r1(inp.precipitation), temperature: r1(inp.temperature), ndvi: r3(inp.ndvi), ndsi: r3(inp.ndsi) },
      };
    };
    return {
      regionId: it.region._id,
      name: it.region.name,
      province: it.region.province,
      years: it.years,
      normal: sc(0, 'normal'),
      wet: sc(1, 'wet'),
      dry: sc(2, 'dry'),
    };
  });

  res.json({
    success: true,
    month,
    monthName: MONTH_NAMES[month - 1],
    thresholds: th,
    note: 'Seasonal outlook: the model applied to historical conditions of this calendar month. It is not a weather forecast.',
    regions: regionsOut,
  });
});
