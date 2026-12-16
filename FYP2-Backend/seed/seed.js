const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();
const mongoose = require('mongoose');
const Region = require('../models/Region');
const EnvironmentalData = require('../models/EnvironmentalData');
const User = require('../models/User');

// ---------- Sindh districts ----------
const REGIONS = [
  { name: 'Hyderabad', latitude: 25.396, longitude: 68.3578, rain: 1.0, tempOffset: 0 },
  { name: 'Karachi', latitude: 24.8607, longitude: 67.0011, rain: 0.6, tempOffset: -2 },
  { name: 'Sukkur', latitude: 27.7052, longitude: 68.8574, rain: 0.9, tempOffset: 2 },
  { name: 'Larkana', latitude: 27.559, longitude: 68.2123, rain: 0.9, tempOffset: 2 },
  { name: 'Badin', latitude: 24.656, longitude: 68.837, rain: 1.1, tempOffset: -1 },
  { name: 'Thatta', latitude: 24.7461, longitude: 67.9239, rain: 0.8, tempOffset: -1 },
  { name: 'Jamshoro', latitude: 25.4283, longitude: 68.28, rain: 0.9, tempOffset: 1 },
  { name: 'Dadu', latitude: 26.7319, longitude: 67.775, rain: 0.9, tempOffset: 1 },
  { name: 'Khairpur', latitude: 27.5295, longitude: 68.7592, rain: 0.85, tempOffset: 2 },
  { name: 'Sanghar', latitude: 26.0469, longitude: 68.9481, rain: 1.0, tempOffset: 1 },
];

// ---------- reproducible random numbers ----------
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(2026);
const noise = () => rand() + rand() + rand() - 1.5; // approx bell curve

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const round = (v, d = 2) => Number(v.toFixed(d));

function dayOfYear(date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  return Math.floor((date.getTime() - start) / 86400000);
}

function buildRecords(regionDoc, cfg, days = 365) {
  const records = [];
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today - i * 86400000);
    const doy = dayOfYear(date);

    // monsoon peak around late July / early August (day ~215)
    const monsoon = Math.exp(-Math.pow(doy - 215, 2) / (2 * 35 * 35));
    const monsoonLag = Math.exp(-Math.pow(doy - 245, 2) / (2 * 45 * 45));

    const rainy = rand() < 0.08 + 0.6 * monsoon;
    const precipitation = round(
      rainy ? (rand() * monsoon * 110 + rand() * 6) * cfg.rain : rand() * 1.5
    );

    const temperature = round(
      25 + 10 * Math.sin((2 * Math.PI * (doy - 110)) / 365) + cfg.tempOffset + noise() * 2
    );

    const ndvi = round(clamp(0.18 + 0.3 * monsoonLag + noise() * 0.05, 0.05, 0.8), 3);
    const ndsi = round(clamp(0.02 + noise() * 0.03, 0, 1), 3);

    // NOTE: temporary synthetic target (same as frontend mock formula)
    const floodRiskTarget = round(
      clamp(precipitation * 0.6 + temperature * 0.1 - ndvi * 40 + ndsi * 20 + noise() * 3, 0, 100)
    );

    records.push({
      region: regionDoc._id,
      date,
      precipitation,
      temperature,
      ndvi,
      ndsi,
      floodRiskTarget,
      source: 'sample-synthetic',
      dataVersion: 'sample-v1',
    });
  }
  return records;
}

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');

  // 1) regions (dobara chalane par duplicate nahi banenge)
  const regionDocs = [];
  for (const r of REGIONS) {
    const doc = await Region.findOneAndUpdate(
      { name: r.name },
      { name: r.name, province: 'Sindh', latitude: r.latitude, longitude: r.longitude, isActive: true },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    regionDocs.push({ doc, cfg: r });
  }
  console.log(`Regions ready: ${regionDocs.length}`);

  // 2) sample data (sirf jab --regions-only na ho)
  if (!process.argv.includes('--regions-only')) {
    const removed = await EnvironmentalData.deleteMany({ source: 'sample-synthetic' });
    console.log(`Old sample records removed: ${removed.deletedCount}`);

    const all = regionDocs.flatMap(({ doc, cfg }) => buildRecords(doc, cfg));
    await EnvironmentalData.insertMany(all, { ordered: false });
    console.log(`Sample records inserted: ${all.length}`);
  }

  // 3) optional: ek user ko admin banana
  if (process.env.ADMIN_EMAIL) {
    const res = await User.updateOne(
      { email: process.env.ADMIN_EMAIL.toLowerCase() },
      { role: 'admin' }
    );
    console.log(
      res.matchedCount
        ? `Admin role set for ${process.env.ADMIN_EMAIL}`
        : 'Admin email not found (register first)'
    );
  }

  await mongoose.disconnect();
  console.log('Seeding complete');
}

seed().catch(async (err) => {
  console.error('Seed error:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});