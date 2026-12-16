const Setting = require('../models/Setting');

const DEFAULT_THRESHOLDS = { moderate: 45, high: 75, alertsEnabled: true };

// Risk index (0-100) ko Low / Moderate / High mein badalna
const riskLevel = (index, t = DEFAULT_THRESHOLDS) => {
  if (index === null || index === undefined || Number.isNaN(index)) return null;
  if (index >= t.high) return 'High';
  if (index >= t.moderate) return 'Moderate';
  return 'Low';
};

// User ki settings se thresholds (agar settings na hon to default)
const getThresholds = async (userId) => {
  if (!userId) return { ...DEFAULT_THRESHOLDS };
  const s = await Setting.findOne({ user: userId }).lean();
  if (!s) return { ...DEFAULT_THRESHOLDS };
  return { moderate: s.moderateThreshold, high: s.highThreshold, alertsEnabled: s.alertsEnabled };
};

module.exports = { DEFAULT_THRESHOLDS, riskLevel, getThresholds };
