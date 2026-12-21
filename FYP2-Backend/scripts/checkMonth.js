// Shows what the database and the model say for one month, and how the risk index is distributed.
// Usage: npm run check:month -- 2010-08
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();
const mongoose = require('mongoose');
const Region = require('../models/Region');
const EnvironmentalData = require('../models/EnvironmentalData');
const { isModelReady, predictBatch } = require('../services/mlService');

const month = process.argv[2];
if (!/^\d{4}-\d{2}$/.test(month || '')) {
  console.error('Usage: npm run check:month -- YYYY-MM   (example: npm run check:month -- 2010-08)');
  process.exit(1);
}

const pick = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);

    const totalRegions = await Region.countDocuments({ isActive: true });
    const recs = await EnvironmentalData.find({ date: { $gte: start, $lt: end } })
      .populate('region', 'name province')
      .lean();
    recs.sort((a, b) => (b.floodRiskTarget ?? -1) - (a.floodRiskTarget ?? -1));

    console.log(`\n=== ${month}: data found for ${recs.length} of ${totalRegions} regions ===`);
    console.log('(Regions with no row were removed at import because too many pixels were cloudy/no-data.)');

    let preds = null;
    if (isModelReady() && recs.length) preds = (await predictBatch(recs)).predictions;
    else console.log('Model is not trained, so only observed values are shown.');

    console.table(
      recs.map((r, i) => ({
        region: r.region.name,
        precipitation_mm: r.precipitation,
        floodPct: r.floodPct ?? null,
        observedIndex: r.floodRiskTarget ?? null,
        modelIndex: preds ? preds[i] : 'n/a',
      }))
    );

    const all = (await EnvironmentalData.find({ floodRiskTarget: { $ne: null } }).select('floodRiskTarget').lean())
      .map((d) => d.floodRiskTarget)
      .sort((a, b) => a - b);
    console.log(`Risk index distribution over the whole dataset (n=${all.length}):`);
    console.log({
      median: pick(all, 50),
      p90: pick(all, 90),
      p95: pick(all, 95),
      p99: pick(all, 99),
      max: all[all.length - 1],
    });
    console.log('Default thresholds are Moderate >= 45 and High >= 75 (Settings page). If p95 is far below 45, lower them.');

    const top = await EnvironmentalData.aggregate([
      { $match: { floodRiskTarget: { $ne: null } } },
      { $group: { _id: '$date', avg: { $avg: '$floodRiskTarget' }, max: { $max: '$floodRiskTarget' }, regions: { $sum: 1 } } },
      { $sort: { avg: -1 } },
      { $limit: 10 },
    ]);
    console.log('\nTop 10 months by average observed index (should include known flood years, e.g. 2010/2011):');
    console.table(
      top.map((t) => ({ month: t._id.toISOString().slice(0, 7), avgIndex: Number(t.avg.toFixed(1)), maxIndex: Number(t.max.toFixed(1)), regions: t.regions }))
    );
  } catch (e) {
    console.error('Check failed:', e.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();