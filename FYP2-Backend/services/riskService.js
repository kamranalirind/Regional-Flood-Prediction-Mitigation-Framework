const Region = require('../models/Region');
const EnvironmentalData = require('../models/EnvironmentalData');
const { isModelReady, predictBatch } = require('./mlService');
const { riskLevel } = require('../utils/risk');

const round1 = (v) => (v === null || v === undefined ? null : Number(Number(v).toFixed(1)));

// Har region ka sab se naya record + uska risk index
// (model train ho to model ki prediction, warna observed floodRiskTarget)
// month = 'YYYY-MM' dene par us mahine ka data (jaise '2010-08'), warna sab se naya data
async function latestRegionRisks(thresholds, month = null) {
  const regions = await Region.find({ isActive: true }).sort('name').lean();

  const pipeline = [];
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    pipeline.push({ $match: { date: { $gte: start, $lt: end } } });
  }
  pipeline.push(
    { $sort: { date: -1 } },
    { $group: { _id: '$region', doc: { $first: '$$ROOT' } } }
  );
  const latest = await EnvironmentalData.aggregate(pipeline);
  const byRegion = new Map(latest.map((l) => [String(l._id), l.doc]));
  const rows = regions
    .map((region) => ({ region, rec: byRegion.get(String(region._id)) }))
    .filter((x) => x.rec);

  let preds = null;
  let source = 'observed';
  if (rows.length && isModelReady()) {
    try {
      preds = (await predictBatch(rows.map((x) => x.rec))).predictions;
      source = 'model';
    } catch (e) {
      console.error('Batch prediction failed, observed values use ho rahi hain:', e.message);
    }
  }

  return rows.map((x, i) => {
    const raw = preds ? preds[i] : x.rec.floodRiskTarget;
    const riskIndex = raw === null || raw === undefined ? null : round1(raw);
    return {
      regionId: x.region._id,
      name: x.region.name,
      province: x.region.province,
      latitude: x.region.latitude,
      longitude: x.region.longitude,
      date: x.rec.date,
      riskIndex,
      riskLevel: riskLevel(riskIndex, thresholds),
      source,
      inputs: {
        precipitation: x.rec.precipitation,
        temperature: x.rec.temperature,
        ndvi: x.rec.ndvi,
        ndsi: x.rec.ndsi,
      },
    };
  });
}

// Database mein data kis date range ka hai
async function dataRange() {
  const r = await EnvironmentalData.aggregate([
    { $group: { _id: null, min: { $min: '$date' }, max: { $max: '$date' } } },
  ]);
  if (!r.length) return { min: null, max: null };
  const fmt = (d) => new Date(d).toISOString().slice(0, 7);
  return { min: fmt(r[0].min), max: fmt(r[0].max) };
}

module.exports = { latestRegionRisks, dataRange };
