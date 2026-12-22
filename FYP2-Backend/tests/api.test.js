/**
 * Automated API test suite for the Regional Flood Prediction and Mitigation Framework.
 *
 * It starts the Express app, fills a SEPARATE test database with generated data, runs the
 * test cases below and prints a PASS / FAIL table. It never touches your real database.
 *
 * Setup:  nothing, the test database is derived from MONGO_URI (database name + "_test").
 *         Optional: set MONGO_URI_TEST yourself (the database name must end with "_test").
 * Run:    npm run test:api
 * Needs:  Python with pandas, numpy, scikit-learn and joblib (the same as "npm run train").
 */
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

// Test database: MONGO_URI_TEST if it is set, otherwise the same connection string as MONGO_URI
// with "_test" added to the database name (the real database is never used).
function testUriFrom(uri) {
  const m = (uri || '').match(/^(mongodb(?:\+srv)?:\/\/[^/?]+)\/?([^?]*)(\?.*)?$/);
  if (!m) return null;
  const db = m[2] || 'flood_fyp';
  return `${m[1]}/${db.endsWith('_test') ? db : db + '_test'}${m[3] || ''}`;
}
const URI = (process.env.MONGO_URI_TEST || '').trim() || testUriFrom(process.env.MONGO_URI);
if (!URI) {
  console.error('Could not find a database connection string. Set MONGO_URI in .env.');
  process.exit(1);
}
const dbName = (URI.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/) || [])[1];
if (!dbName || !dbName.endsWith('_test') || dbName.includes('.')) {
  console.error(`Refusing to run: the test database name must end with "_test" and must not contain dots (found "${dbName || ''}").`);
  console.error('Fix: remove MONGO_URI_TEST from .env, the tests will build the test database name from MONGO_URI.');
  process.exit(1);
}
console.log(`Using test database: ${dbName}`);
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const Region = require('../models/Region');
const Env = require('../models/EnvironmentalData');
const User = require('../models/User');
const app = require('../app');
const { isModelReady } = require('../services/mlService');
const regionList = require('../seed/regions');

const PORT = 5099;
const BASE = `http://localhost:${PORT}/api`;
const OUT_DIR = path.join(__dirname, '..', 'ml', 'output');
const BACKUP_DIR = OUT_DIR + '_backup';
// The tests train a throw-away model. Your real trained model is moved aside first and restored afterwards.
function backupModel() {
  fs.rmSync(BACKUP_DIR, { recursive: true, force: true });
  if (fs.existsSync(OUT_DIR)) fs.renameSync(OUT_DIR, BACKUP_DIR);
  fs.mkdirSync(OUT_DIR, { recursive: true });
}
function restoreModel() {
  if (!fs.existsSync(BACKUP_DIR)) { fs.rmSync(OUT_DIR, { recursive: true, force: true }); return; }
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.renameSync(BACKUP_DIR, OUT_DIR);
}
process.on('SIGINT', () => { restoreModel(); process.exit(130); });

// ---------- generated test data (seeded, reproducible) ----------
const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function buildData(regions) {
  const rng = mulberry32(7);
  const noise = () => rng() + rng() + rng() - 1.5;
  const docs = [];
  for (const r of regions) {
    for (let y = 2001; y <= 2021; y++) {
      for (let m = 1; m <= 12; m++) {
        const monsoon = Math.exp(-((m - 7.5) ** 2) / (2 * 1.2 ** 2));
        const precipitation = Number(Math.max(0, rng() * (10 * monsoon + 2) * 2).toFixed(2));
        const temperature = Number((25 + 10 * Math.sin(((m - 4) / 12) * 2 * Math.PI) + noise() * 1.5).toFixed(2));
        const ndvi = Number(clamp(0.2 + 0.25 * Math.exp(-((m - 8.5) ** 2) / 4) + noise() * 0.03, 0.02, 0.9).toFixed(3));
        const ndsi = Number(clamp(Math.abs(0.05 + noise() * 0.03), 0, 1).toFixed(3));
        const bump = (y === 2010 || y === 2011) && (m === 8 || m === 9) ? 30 : 0;
        const flood = clamp(precipitation * 0.5 + noise() * 5 - ndvi * 10 + bump, 0, 100);
        docs.push({
          region: r._id, date: new Date(Date.UTC(y, m - 1, 1)), precipitation, temperature, ndvi, ndsi,
          floodPct: Number((flood / 3).toFixed(3)), validFrac: 0.9, floodRiskTarget: Number(flood.toFixed(2)),
          source: 'test-data', dataVersion: 'test-v1',
        });
      }
    }
  }
  return docs;
}

// ---------- tiny test runner ----------
const results = [];
const assert = (cond, msg) => { if (!cond) throw new Error(msg || 'assertion failed'); };
let counter = 0;
async function tc(module, input, expected, fn) {
  const id = `TC-${String(++counter).padStart(2, '0')}`;
  try {
    await fn();
    results.push({ id, module, input, expected, result: 'PASS' });
  } catch (e) {
    results.push({ id, module, input, expected, result: 'FAIL', error: e.message });
  }
}
async function call(method, p, body, token) {
  const r = await fetch(BASE + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const ct = r.headers.get('content-type') || '';
  return { status: r.status, data: ct.includes('json') ? await r.json() : await r.text() };
}

(async () => {
  await mongoose.connect(URI);
  await mongoose.connection.dropDatabase();
  await Promise.all([Region.init(), Env.init(), User.init()]);
  backupModel(); // start from "model not trained"

  const regions = [];
  for (const r of regionList.slice(0, 10)) regions.push(await Region.create({ ...r, isActive: true }));
  await Env.insertMany(buildData(regions));
  const reg0 = String(regions[0]._id);
  const server = app.listen(PORT);

  let admin, researcher, viewer, alertId;

  await tc('System', 'GET /api/health', 'Status 200, database connected, model not trained yet', async () => {
    const r = await call('GET', '/health');
    assert(r.status === 200 && r.data.db === 'connected' && r.data.modelReady === false);
  });
  await tc('Authentication', 'Register with valid name, e-mail and password', '201 Created, JWT token and user (role researcher) returned', async () => {
    const r = await call('POST', '/auth/register', { name: 'Admin User', email: 'admin@test.com', password: '123456' });
    assert(r.status === 201 && r.data.token && r.data.user.role === 'researcher');
    await User.updateOne({ email: 'admin@test.com' }, { role: 'admin' });
    const r2 = await call('POST', '/auth/register', { name: 'Research User', email: 'res@test.com', password: '123456' });
    const r3 = await call('POST', '/auth/register', { name: 'View User', email: 'view@test.com', password: '123456' });
    await User.updateOne({ email: 'view@test.com' }, { role: 'viewer' });
    researcher = r2.data.token; viewer = r3.data.token;
  });
  await tc('Authentication', 'Register with an e-mail that already exists', '400 Bad Request, duplicate e-mail rejected', async () => {
    const r = await call('POST', '/auth/register', { name: 'Again', email: 'admin@test.com', password: '123456' });
    assert(r.status === 400);
  });
  await tc('Authentication', 'Register with a password shorter than 6 characters', '400 Bad Request, validation message', async () => {
    const r = await call('POST', '/auth/register', { name: 'Short', email: 'short@test.com', password: '123' });
    assert(r.status === 400 && /6 characters/.test(r.data.message));
  });
  await tc('Authentication', 'Login with valid credentials', '200 OK and JWT token', async () => {
    const r = await call('POST', '/auth/login', { email: 'admin@test.com', password: '123456' });
    assert(r.status === 200 && r.data.token);
    admin = r.data.token;
  });
  await tc('Authentication', 'Login with a wrong password', '401 Unauthorized', async () => {
    const r = await call('POST', '/auth/login', { email: 'admin@test.com', password: 'wrong-pass' });
    assert(r.status === 401);
  });
  await tc('Security', 'Open a protected route without a token', '401 Unauthorized', async () => {
    assert((await call('GET', '/regions')).status === 401);
  });
  await tc('Security', 'Open a protected route with a tampered token', '401 Unauthorized', async () => {
    assert((await call('GET', '/regions', null, admin + 'x')).status === 401);
  });
  await tc('Regions', 'GET /api/regions with a valid token', 'List of all active regions (10 in the test data)', async () => {
    const r = await call('GET', '/regions', null, admin);
    assert(r.status === 200 && r.data.regions.length === 10);
  });
  await tc('Dashboard', 'GET /api/dashboard/summary before training', 'Summary built from observed values (no model yet)', async () => {
    const r = await call('GET', '/dashboard/summary', null, admin);
    assert(r.status === 200 && r.data.summary.riskSource === 'observed' && r.data.summary.avgRisk !== null);
  });
  await tc('Dashboard', 'GET /api/dashboard/trends?months=12', 'Exactly 12 monthly points with labels', async () => {
    const r = await call('GET', '/dashboard/trends?months=12', null, admin);
    assert(r.status === 200 && r.data.trend.length === 12 && r.data.trend[0].name);
  });
  await tc('Satellite values', 'Indicators of one region for 2010-08', '200 OK, four indicator values for that month', async () => {
    const r = await call('GET', `/regions/${reg0}/indicators?month=2010-08`, null, admin);
    assert(r.status === 200 && typeof r.data.indicators.precipitation === 'number' && r.data.date.startsWith('2010-08'));
  });
  await tc('Satellite values', 'Indicators of one region without a month', '200 OK, the latest month (2021-12)', async () => {
    const r = await call('GET', `/regions/${reg0}/indicators`, null, admin);
    assert(r.status === 200 && r.data.date.startsWith('2021-12'));
  });
  await tc('Satellite values', 'Month with no data, bad month format, bad region id', '404, 400 and 400', async () => {
    assert((await call('GET', `/regions/${reg0}/indicators?month=1990-01`, null, admin)).status === 404);
    assert((await call('GET', `/regions/${reg0}/indicators?month=abc`, null, admin)).status === 400);
    assert((await call('GET', '/regions/123/indicators', null, admin)).status === 400);
  });
  await tc('Models', 'GET /api/models before any training', 'trained = false, empty list', async () => {
    const r = await call('GET', '/models', null, admin);
    assert(r.data.trained === false && r.data.models.length === 0);
  });
  await tc('Prediction', 'Run a prediction before the model is trained', '503 Service Unavailable with a clear message', async () => {
    const r = await call('POST', '/predictions', { precipitation: 80, temperature: 30, ndvi: 0.4, ndsi: 0.1 }, admin);
    assert(r.status === 503);
  });
  await tc('Role-based access', 'Researcher calls POST /api/models/train', '403 Forbidden (admin only)', async () => {
    assert((await call('POST', '/models/train', null, researcher)).status === 403);
  });
  await tc('Model training', 'Administrator calls POST /api/models/train', '201 Created, four models trained, exactly one marked best', async () => {
    const r = await call('POST', '/models/train', null, admin);
    assert(r.status === 201, JSON.stringify(r.data).slice(0, 200));
    const names = r.data.models.map((m) => m.modelName).sort().join('|');
    assert(r.data.models.length === 4 && names === 'Decision Tree|Linear Regression|Random Forest|SVR');
    assert(r.data.models.filter((m) => m.isBest).length === 1 && r.data.models.every((m) => typeof m.metrics.r2 === 'number'));
    assert(isModelReady());
  });
  await tc('Model training', 'Train the models a second time', 'Still four models in the latest run and exactly one best', async () => {
    assert((await call('POST', '/models/train', null, admin)).status === 201);
    const r = await call('GET', '/models', null, admin);
    assert(r.data.models.length === 4 && r.data.models.filter((m) => m.isBest).length === 1);
  });
  await tc('Prediction', 'Valid indicators and a region', '201 Created, risk index (0-100) and risk level returned', async () => {
    const r = await call('POST', '/predictions', { precipitation: 200, temperature: 34, ndvi: 0.2, ndsi: 0.02, regionId: reg0 }, admin);
    assert(r.status === 201 && r.data.prediction.riskIndex >= 0 && r.data.prediction.riskIndex <= 100);
    assert(['Low', 'Moderate', 'High'].includes(r.data.prediction.riskLevel));
  });
  await tc('Prediction', 'NDVI outside the range -1 to 1', '400 Bad Request, validation message', async () => {
    const r = await call('POST', '/predictions', { precipitation: 200, temperature: 34, ndvi: 5, ndsi: 0.02 }, admin);
    assert(r.status === 400);
  });
  await tc('Role-based access', 'Viewer calls POST /api/predictions', '403 Forbidden', async () => {
    assert((await call('POST', '/predictions', { precipitation: 20, temperature: 30, ndvi: 0.3, ndsi: 0.02 }, viewer)).status === 403);
  });
  await tc('Prediction', 'Prediction history and CSV export', 'History lists the saved prediction, CSV starts with a header row', async () => {
    const r = await call('GET', '/predictions', null, admin);
    assert(r.status === 200 && r.data.predictions.length >= 1);
    const c = await call('GET', '/predictions/export', null, admin);
    assert(c.status === 200 && String(c.data).startsWith('createdAt,region'));
  });
  await tc('Risk map', 'GET /api/regions/risk (latest month)', 'One entry per region, values come from the model', async () => {
    const r = await call('GET', '/regions/risk', null, admin);
    assert(r.status === 200 && r.data.regions.length === 10 && r.data.regions[0].source === 'model');
  });
  let maxPred = 0;
  await tc('Risk map', 'GET /api/regions/risk?month=2010-08', 'Entries for the chosen month and the data range (2001-01 to 2021-12)', async () => {
    const r = await call('GET', '/regions/risk?month=2010-08', null, admin);
    assert(r.status === 200 && r.data.regions.length === 10 && r.data.range.min === '2001-01' && r.data.range.max === '2021-12');
    maxPred = Math.max(...r.data.regions.map((x) => x.riskIndex));
  });
  await tc('Settings', 'Update thresholds with valid values', '200 OK, saved values returned', async () => {
    const mod = Math.max(1, Number((maxPred * 0.5).toFixed(1)));
    const high = Math.min(100, Number((maxPred * 0.95 + 0.1).toFixed(1)));
    assert(mod < high, `could not build thresholds (max prediction ${maxPred})`);
    const r = await call('PUT', '/settings', { moderateThreshold: mod, highThreshold: high }, admin);
    assert(r.status === 200 && r.data.settings.highThreshold === high);
  });
  await tc('Settings', 'Moderate threshold higher than the High threshold', '400 Bad Request', async () => {
    assert((await call('PUT', '/settings', { moderateThreshold: 50, highThreshold: 40 }, admin)).status === 400);
  });
  await tc('Settings', 'Read settings back', 'Previously saved thresholds are returned', async () => {
    const r = await call('GET', '/settings', null, admin);
    assert(r.status === 200 && r.data.settings.moderateThreshold < r.data.settings.highThreshold);
  });
  await tc('Alerts', 'POST /api/alerts/scan for 2010-08', 'At least one alert created from the flood month', async () => {
    const r = await call('POST', '/alerts/scan', { month: '2010-08' }, admin);
    assert(r.status === 200 && r.data.scanned === 10 && r.data.created > 0, JSON.stringify(r.data));
  });
  await tc('Alerts', 'Scan the same month again', 'No duplicate alerts (created = 0)', async () => {
    const r = await call('POST', '/alerts/scan', { month: '2010-08' }, admin);
    assert(r.status === 200 && r.data.created === 0, JSON.stringify(r.data));
  });
  await tc('Alerts', 'GET /api/alerts', 'Alerts listed with region names', async () => {
    const r = await call('GET', '/alerts', null, admin);
    assert(r.status === 200 && r.data.alerts.length > 0 && r.data.alerts[0].region.name);
    alertId = r.data.alerts[0]._id;
  });
  await tc('Alerts', 'Change alert status; invalid status; invalid id', '200 for "investigating", 400 for a bad status, 400 for a bad id', async () => {
    const a = await call('PATCH', `/alerts/${alertId}`, { status: 'investigating' }, admin);
    assert(a.status === 200 && a.data.alert.status === 'investigating');
    assert((await call('PATCH', `/alerts/${alertId}`, { status: 'bogus' }, admin)).status === 400);
    assert((await call('PATCH', '/alerts/123', { status: 'resolved' }, admin)).status === 400);
  });
  await tc('Role-based access', 'Viewer calls PATCH /api/alerts/:id', '403 Forbidden', async () => {
    assert((await call('PATCH', `/alerts/${alertId}`, { status: 'resolved' }, viewer)).status === 403);
  });
  await tc('Alerts', 'Alert history CSV export', 'CSV file with a header row and the stored alerts', async () => {
    const r = await call('GET', '/alerts/export', null, admin);
    assert(r.status === 200 && String(r.data).startsWith('createdAt,region') && String(r.data).split('\n').length > 1);
  });
  await tc('Role-based access', 'Viewer calls DELETE /api/alerts?status=all', '403 Forbidden', async () => {
    assert((await call('DELETE', '/alerts?status=all', null, viewer)).status === 403);
  });
  await tc('Alerts', 'Clear alerts: invalid scope, resolved only, then all', '400 for a bad scope, resolved alerts removed first, then the list is empty', async () => {
    assert((await call('DELETE', '/alerts?status=bogus', null, admin)).status === 400);
    assert((await call('PATCH', `/alerts/${alertId}`, { status: 'resolved' }, admin)).status === 200);
    const a = await call('DELETE', '/alerts?status=resolved', null, admin);
    assert(a.status === 200 && a.data.deleted >= 1, JSON.stringify(a.data));
    const before = (await call('GET', '/alerts', null, admin)).data.alerts.length;
    const b = await call('DELETE', '/alerts?status=all', null, admin);
    assert(b.status === 200 && b.data.deleted === before, JSON.stringify(b.data));
    assert((await call('GET', '/alerts', null, admin)).data.alerts.length === 0);
  });
  await tc('Impact analysis', 'GET /api/analysis', '4 correlations, 4 importance weights, ranked regions, 12 monthly averages', async () => {
    const r = await call('GET', '/analysis', null, admin);
    assert(r.status === 200 && r.data.correlations.length === 4 && r.data.importance.length === 4 && r.data.topRegions.length === 10 && r.data.monthly.length === 12);
  });
  await tc('Risk outlook', 'GET /api/outlook?month=8 (viewer allowed)', 'One entry per region with normal, wet and dry scenarios (index 0-100) and a risk level', async () => {
    const r = await call('GET', '/outlook?month=8', null, viewer);
    assert(r.status === 200 && r.data.monthName === 'August' && r.data.regions.length === 10, JSON.stringify(r.data).slice(0, 200));
    for (const x of r.data.regions) {
      for (const sc of ['normal', 'wet', 'dry']) {
        assert(x[sc].riskIndex >= 0 && x[sc].riskIndex <= 100 && ['Low', 'Moderate', 'High'].includes(x[sc].riskLevel));
      }
      assert(x.wet.inputs.precipitation >= x.dry.inputs.precipitation);
    }
  });
  await tc('Risk outlook', 'GET /api/outlook with month 13 and without a month', '400 Bad Request', async () => {
    assert((await call('GET', '/outlook?month=13', null, admin)).status === 400);
    assert((await call('GET', '/outlook', null, admin)).status === 400);
  });
  await tc('Dashboard', 'GET /api/dashboard/summary after training', 'Values come from the model and the best model is reported', async () => {
    const r = await call('GET', '/dashboard/summary', null, admin);
    assert(r.data.summary.riskSource === 'model' && r.data.summary.bestModel && r.data.summary.bestModel.name);
  });
  await tc('System', 'Request an unknown route', '404 Not Found in JSON format', async () => {
    const r = await call('GET', '/does-not-exist', null, admin);
    assert(r.status === 404 && r.data.success === false);
  });

  // ---------- report ----------
  const failed = results.filter((r) => r.result === 'FAIL');
  console.log('\nAPI TEST RESULTS');
  console.log('================');
  for (const r of results) console.log(`${r.result}  ${r.id}  [${r.module}] ${r.input}${r.error ? '\n      -> ' + r.error : ''}`);
  console.log(`\n${results.length - failed.length} of ${results.length} test cases passed.`);
  fs.writeFileSync(path.join(__dirname, 'last_run.json'), JSON.stringify(results, null, 2));

  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  restoreModel();
  process.exit(failed.length ? 1 : 0);
})().catch(async (e) => {
  console.error('Test run crashed:', e.message);
  try { await mongoose.disconnect(); } catch (_) {}
  restoreModel();
  process.exit(2);
});
