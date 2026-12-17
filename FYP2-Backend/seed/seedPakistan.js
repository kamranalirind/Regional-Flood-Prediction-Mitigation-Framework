// Pakistan ke sab regions (districts) database mein daalta hai. Dobara chalane par duplicate nahi bante.
// Chalane ka tareeqa:  npm run seed:pk
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();
const mongoose = require('mongoose');
const Region = require('../models/Region');
const User = require('../models/User');
const regions = require('./regions');

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    for (const r of regions) {
      await Region.findOneAndUpdate(
        { name: r.name },
        { ...r, isActive: true },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
    }
    console.log(`Regions ready: ${regions.length}`);
    const byProvince = regions.reduce((a, r) => ((a[r.province] = (a[r.province] || 0) + 1), a), {});
    console.log(byProvince);

    if (process.env.ADMIN_EMAIL) {
      const res = await User.updateOne({ email: process.env.ADMIN_EMAIL.toLowerCase() }, { role: 'admin' });
      console.log(res.matchedCount ? `Admin role set for ${process.env.ADMIN_EMAIL}` : 'Admin email not found (register first)');
    }
  } catch (e) {
    console.error('Seed error:', e.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
