const Setting = require('../models/Setting');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

const getOrCreate = async (userId) => {
  let s = await Setting.findOne({ user: userId });
  if (!s) s = await Setting.create({ user: userId });
  return s;
};

// GET /api/settings
exports.get = asyncHandler(async (req, res) => {
  res.json({ success: true, settings: await getOrCreate(req.user._id) });
});

// PUT /api/settings
exports.update = asyncHandler(async (req, res) => {
  const s = await getOrCreate(req.user._id);
  const { highThreshold, moderateThreshold, alertsEnabled, bufferHours, regionFocus } = req.body;

  const high = highThreshold !== undefined ? Number(highThreshold) : s.highThreshold;
  const mod = moderateThreshold !== undefined ? Number(moderateThreshold) : s.moderateThreshold;
  if ([high, mod].some((v) => Number.isNaN(v) || v < 0 || v > 100)) {
    throw httpError(400, 'Thresholds 0 se 100 ke beech hone chahiye');
  }
  if (mod >= high) throw httpError(400, 'Moderate threshold, High threshold se chhota hona chahiye');

  s.highThreshold = high;
  s.moderateThreshold = mod;
  if (alertsEnabled !== undefined) s.alertsEnabled = Boolean(alertsEnabled);
  if (bufferHours !== undefined) {
    const b = Number(bufferHours);
    if (Number.isNaN(b) || b < 1 || b > 168) throw httpError(400, 'bufferHours 1 se 168 ke beech hona chahiye');
    s.bufferHours = b;
  }
  if (regionFocus !== undefined) s.regionFocus = String(regionFocus);
  await s.save();
  res.json({ success: true, settings: s });
});
