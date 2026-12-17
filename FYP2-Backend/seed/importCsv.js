// GEE se aayi CSV ko database mein daalta hai.
// Usage: npm run import:csv -- data/file.csv [dataVersion] [source] [--clear-sample]
//
// Har import ke baad poore database ka floodRiskTarget dobara scale hota hai:
//   floodRiskTarget = floodPct / (sab regions aur sab mahino mein sab se bada floodPct) * 100
// Is liye alag alag provinces ki CSV alag alag chalane par bhi label ek hi scale par rehta hai.
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();
const fs = require('fs');
const csv = require('csv-parser');
const mongoose = require('mongoose');
const Region = require('../models/Region');
const EnvironmentalData = require('../models/EnvironmentalData');

const args = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith('--'));
const [file, version = 'real-v1', source = 'GEE'] = args.filter((a) => !a.startsWith('--'));

if (!file) {
  console.error('Usage: npm run import:csv -- <file.csv> [dataVersion] [source] [--clear-sample]');
  process.exit(1);
}

const num = (v) => (v === undefined || v === null || String(v).trim() === '' ? null : Number(v));
const MIN_VALID = 0.5; // jin mahino mein 50% se kam pixels valid hon (badal wagaira) unhe chhod dein

async function renormalizeAll() {
  const agg = await EnvironmentalData.aggregate([
    { $match: { floodPct: { $ne: null } } },
    { $group: { _id: null, max: { $max: '$floodPct' }, n: { $sum: 1 } } },
  ]);
  if (!agg.length || !(agg[0].max > 0)) return { max: 0, n: 0 };
  const { max, n } = agg[0];

  const cursor = EnvironmentalData.find({ floodPct: { $ne: null } }).select('floodPct').lean().cursor();
  let ops = [];
  for await (const d of cursor) {
    ops.push({
      updateOne: {
        filter: { _id: d._id },
        update: { $set: { floodRiskTarget: Number(((d.floodPct / max) * 100).toFixed(2)) } },
      },
    });
    if (ops.length === 1000) {
      await EnvironmentalData.bulkWrite(ops, { ordered: false });
      ops = [];
    }
  }
  if (ops.length) await EnvironmentalData.bulkWrite(ops, { ordered: false });
  return { max, n };
}

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');

  const regions = await Region.find();
  const byName = Object.fromEntries(regions.map((r) => [r.name.toLowerCase(), r._id]));

  const rows = await new Promise((resolve, reject) => {
    const out = [];
    fs.createReadStream(file)
      .pipe(csv())
      .on('data', (d) => out.push(d))
      .on('end', () => resolve(out))
      .on('error', reject);
  });
  console.log(`Rows read: ${rows.length}`);

  const usable = rows.filter((r) => num(r.validFrac) === null || num(r.validFrac) >= MIN_VALID);
  console.log(`Low-quality (cloudy) rows skipped: ${rows.length - usable.length}`);

  const ops = [];
  const skipped = { unknownRegion: new Set(), badRow: 0 };

  for (const r of usable) {
    const name = (r.region || '').trim();
    const regionId = byName[name.toLowerCase()];
    if (!regionId) {
      skipped.unknownRegion.add(name);
      continue;
    }

    const date = new Date(r.date);
    const precipitation = num(r.precipitation);
    const temperature = num(r.temperature);
    const ndvi = num(r.ndvi);
    const ndsi = num(r.ndsi);
    const floodPct = num(r.floodPct);
    const validFrac = num(r.validFrac);

    const required = [precipitation, temperature, ndvi, ndsi];
    if (isNaN(date.getTime()) || required.some((v) => v === null || Number.isNaN(v))) {
      skipped.badRow++;
      continue;
    }

    ops.push({
      updateOne: {
        filter: { region: regionId, date },
        update: {
          $set: {
            region: regionId, date, precipitation, temperature, ndvi, ndsi,
            floodPct, validFrac, source, dataVersion: version,
          },
        },
        upsert: true,
      },
    });
  }

  for (let i = 0; i < ops.length; i += 1000) {
    await EnvironmentalData.bulkWrite(ops.slice(i, i + 1000), { ordered: false });
  }
  console.log(`Imported/updated: ${ops.length}`);
  console.log(`Skipped bad rows: ${skipped.badRow}`);
  if (skipped.unknownRegion.size) {
    console.log('Unknown regions (run "npm run seed:pk" first):', [...skipped.unknownRegion]);
  }

  if (flags.includes('--clear-sample')) {
    const removed = await EnvironmentalData.deleteMany({ source: 'sample-synthetic' });
    console.log(`Synthetic sample records removed: ${removed.deletedCount}`);
  }

  const norm = await renormalizeAll();
  console.log(`Label rescaled over ${norm.n} rows. Max floodPct in database = ${Number(norm.max).toFixed(3)} (= 100)`);
  const total = await EnvironmentalData.countDocuments();
  const regionsWithData = (await EnvironmentalData.distinct('region')).length;
  console.log(`Database now has ${total} records for ${regionsWithData} regions`);

  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error('Import error:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
