const EnvironmentalData = require('../models/EnvironmentalData');
const Region = require('../models/Region');
const ModelRun = require('../models/ModelRun');
const asyncHandler = require('../utils/asyncHandler');

const FEATURES = [
  { key: 'precipitation', label: 'Precipitation' },
  { key: 'temperature', label: 'Temperature' },
  { key: 'ndvi', label: 'NDVI (Vegetation)' },
  { key: 'ndsi', label: 'NDSI (Snow)' },
];

const pearson = (xs, ys) => {
  const n = xs.length;
  if (n < 3) return 0;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    dx += (xs[i] - mx) ** 2;
    dy += (ys[i] - my) ** 2;
  }
  const den = Math.sqrt(dx * dy);
  return den === 0 ? 0 : num / den;
};

// GET /api/analysis
exports.analysis = asyncHandler(async (req, res) => {
  const fields = 'date region precipitation temperature ndvi ndsi floodRiskTarget source';
  let data = await EnvironmentalData.find({ floodRiskTarget: { $ne: null }, source: { $ne: 'sample-synthetic' } })
    .select(fields)
    .lean();
  let usedSynthetic = false;
  if (data.length < 30) {
    data = await EnvironmentalData.find({ floodRiskTarget: { $ne: null } }).select(fields).lean();
    usedSynthetic = true;
  }

  const target = data.map((d) => d.floodRiskTarget);
  const correlations = FEATURES.map((f) => ({
    key: f.key,
    label: f.label,
    value: Number(pearson(data.map((d) => d[f.key]), target).toFixed(3)),
  }));

  // Model ki feature importance (sab se naye best model se)
  const best = await ModelRun.findOne({ isBest: true }).sort({ createdAt: -1 }).lean();
  const importance = best
    ? FEATURES.map((f) => ({
        key: f.key,
        label: f.label,
        weight: Number((((best.featureImportance || {})[f.key] || 0) * 100).toFixed(1)),
      }))
    : [];

  // Region-wise historical average risk
  const regions = await Region.find().lean();
  const names = new Map(regions.map((r) => [String(r._id), r.name]));
  const provinces = new Map(regions.map((r) => [String(r._id), r.province]));
  const byRegion = new Map();
  const byMonth = new Map();
  for (const d of data) {
    const rid = String(d.region);
    const r = byRegion.get(rid) || { sum: 0, n: 0, max: 0 };
    r.sum += d.floodRiskTarget;
    r.n += 1;
    r.max = Math.max(r.max, d.floodRiskTarget);
    byRegion.set(rid, r);

    const m = new Date(d.date).getUTCMonth() + 1;
    const mm = byMonth.get(m) || { sum: 0, n: 0 };
    mm.sum += d.floodRiskTarget;
    mm.n += 1;
    byMonth.set(m, mm);
  }
  const topRegions = [...byRegion.entries()]
    .map(([rid, v]) => ({
      name: names.get(rid) || rid,
      province: provinces.get(rid) || '',
      avgRisk: Number((v.sum / v.n).toFixed(1)),
      maxRisk: Number(v.max.toFixed(1)),
    }))
    .sort((a, b) => b.avgRisk - a.avgRisk);

  const monthly = Array.from({ length: 12 }, (_, i) => {
    const v = byMonth.get(i + 1);
    return { month: i + 1, avgRisk: v ? Number((v.sum / v.n).toFixed(1)) : null };
  });

  res.json({
    success: true,
    sampleSize: data.length,
    usedSynthetic,
    correlations,
    importance,
    topRegions,
    monthly,
    bestModel: best ? best.modelName : null,
  });
});
