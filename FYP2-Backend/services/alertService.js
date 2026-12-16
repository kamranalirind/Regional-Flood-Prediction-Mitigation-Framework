const Alert = require('../models/Alert');

// Same region + same level ka koi active/investigating alert pehle se ho to naya nahi banta
async function raiseAlert({ regionId, level, riskIndex, message, predictionId }) {
  const exists = await Alert.findOne({
    region: regionId,
    level,
    status: { $in: ['active', 'investigating'] },
  });
  if (exists) return null;
  return Alert.create({
    region: regionId,
    level,
    riskIndex,
    message,
    prediction: predictionId || undefined,
  });
}

module.exports = { raiseAlert };
