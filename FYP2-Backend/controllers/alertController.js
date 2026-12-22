const mongoose = require('mongoose');
const Alert = require('../models/Alert');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { getThresholds } = require('../utils/risk');
const { latestRegionRisks } = require('../services/riskService');
const { raiseAlert } = require('../services/alertService');
const { toCsv } = require('../utils/csv');

const STATUSES = ['active', 'investigating', 'resolved'];

// GET /api/alerts?status=active
exports.list = asyncHandler(async (req, res) => {
  const filter = {};
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const alerts = await Alert.find(filter)
    .populate('region', 'name province')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ success: true, alerts });
});

// PATCH /api/alerts/:id   { status }
exports.update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid alert id');
  if (!STATUSES.includes(req.body.status)) {
    throw httpError(400, `status must be one of: ${STATUSES.join(', ')}`);
  }
  const alert = await Alert.findByIdAndUpdate(id, { status: req.body.status }, { returnDocument: 'after' })
    .populate('region', 'name province');
  if (!alert) throw httpError(404, 'Alert not found');
  res.json({ success: true, alert });
});

// POST /api/alerts/scan   { month: '2010-08' } (optional)
// -> checks the risk of every region (newest data or the chosen month) and creates alerts
exports.scan = asyncHandler(async (req, res) => {
  const th = await getThresholds(req.user._id);
  if (!th.alertsEnabled) throw httpError(400, 'Alerts are disabled in Settings');

  const month = req.body && req.body.month ? String(req.body.month) : null;
  const risks = await latestRegionRisks(th, month);
  let created = 0;
  for (const r of risks) {
    if (!r.riskLevel || r.riskLevel === 'Low') continue;
    const d = new Date(r.date).toISOString().slice(0, 7);
    const alert = await raiseAlert({
      regionId: r.regionId,
      level: r.riskLevel,
      riskIndex: r.riskIndex,
      message: `${r.riskLevel} flood risk index ${r.riskIndex} for ${r.name} (data month ${d}, ${r.source})`,
    });
    if (alert) created += 1;
  }
  res.json({ success: true, scanned: risks.length, created, source: risks[0] ? risks[0].source : null });
});

// GET /api/alerts/export  (CSV)
exports.exportCsv = asyncHandler(async (req, res) => {
  const alerts = await Alert.find().populate('region', 'name').sort({ createdAt: -1 }).lean();
  const rows = alerts.map((a) => ({
    createdAt: a.createdAt,
    region: a.region ? a.region.name : '',
    level: a.level,
    riskIndex: a.riskIndex,
    status: a.status,
    message: a.message,
  }));
  res.header('Content-Type', 'text/csv');
  res.attachment('alert_history.csv');
  res.send(toCsv(rows, ['createdAt', 'region', 'level', 'riskIndex', 'status', 'message']));
});

// DELETE /api/alerts?status=resolved   or   ?status=all
exports.clear = asyncHandler(async (req, res) => {
  const scope = req.query.status || 'all';
  if (!['resolved', 'all'].includes(scope)) throw httpError(400, 'status must be "resolved" or "all"');
  const result = await Alert.deleteMany(scope === 'resolved' ? { status: 'resolved' } : {});
  res.json({ success: true, deleted: result.deletedCount });
});

// DELETE /api/alerts/:id
exports.remove = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid alert id');
  const alert = await Alert.findByIdAndDelete(id);
  if (!alert) throw httpError(404, 'Alert not found');
  res.json({ success: true });
});
