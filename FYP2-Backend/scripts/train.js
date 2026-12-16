// Terminal se models train karne ke liye:  npm run train
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();
const mongoose = require('mongoose');
const { trainModels } = require('../services/mlService');

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected. Training shuru...');
    const r = await trainModels(null);
    console.log(`\nTrain rows: ${r.trainSize} | Test rows: ${r.testSize} | Test period starts: ${r.splitDate}`);
    if (r.usedSynthetic) console.log('WARNING: real data kam tha, synthetic data par train hua. Is ke results report mein na likhein!');
    console.table(
      r.models.map((m) => ({
        model: m.modelName,
        MAE: m.metrics.mae,
        RMSE: m.metrics.rmse,
        R2: m.metrics.r2,
        best: m.isBest ? 'YES' : '',
      }))
    );
  } catch (e) {
    console.error('Training error:', e.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
