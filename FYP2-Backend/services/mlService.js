const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const EnvironmentalData = require('../models/EnvironmentalData');
const ModelRun = require('../models/ModelRun');
const httpError = require('../utils/httpError');
const { toCsv } = require('../utils/csv');

const ML_DIR = path.join(__dirname, '..', 'ml');
const OUT_DIR = path.join(ML_DIR, 'output');
const DATA_DIR = path.join(ML_DIR, 'data');
const MODEL_FILE = path.join(OUT_DIR, 'best_model.joblib');

const isModelReady = () => fs.existsSync(MODEL_FILE);

// Python script chalana: input stdin se JSON, output stdout se JSON
const runPython = (script, args = [], input = null) =>
  new Promise((resolve, reject) => {
    const python = process.env.PYTHON_PATH || 'python';
    const child = spawn(python, [path.join(ML_DIR, script), ...args], { cwd: ML_DIR });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', (e) =>
      reject(httpError(500, `Python start nahi hua ("${python}"). PYTHON_PATH check karein. ${e.message}`))
    );
    child.on('close', (code) => {
      if (code !== 0) {
        const tail = err.trim().split('\n').slice(-4).join(' | ');
        return reject(httpError(500, `Python error (code ${code}): ${tail}`));
      }
      try {
        resolve(JSON.parse(out));
      } catch (e) {
        reject(httpError(500, `Python output samajh nahi aaya: ${out.slice(0, 200)}`));
      }
    });
    if (input !== null) child.stdin.write(JSON.stringify(input));
    child.stdin.end();
  });

const pickInputs = (r) => ({
  precipitation: Number(r.precipitation),
  temperature: Number(r.temperature),
  ndvi: Number(r.ndvi),
  ndsi: Number(r.ndsi),
});

// rows: [{precipitation, temperature, ndvi, ndsi}] -> { model, predictions: [0-100] }
async function predictBatch(rows) {
  if (!rows.length) return { model: null, predictions: [] };
  if (!isModelReady()) throw httpError(503, 'ML model abhi train nahi hua');
  return runPython('predict.py', [], rows.map(pickInputs));
}

async function trainModels(userId = null) {
  const fields = 'date region precipitation temperature ndvi ndsi floodRiskTarget dataVersion source';
  let records = await EnvironmentalData.find({
    floodRiskTarget: { $ne: null },
    source: { $ne: 'sample-synthetic' },
  })
    .select(fields)
    .lean();

  let usedSynthetic = false;
  if (records.length < 100) {
    records = await EnvironmentalData.find({ floodRiskTarget: { $ne: null } }).select(fields).lean();
    usedSynthetic = true;
  }
  if (records.length < 30) {
    throw httpError(400, 'Training ke liye kam az kam 30 records chahiye. Pehle data import karein.');
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const csvPath = path.join(DATA_DIR, 'training.csv');
  const cols = ['date', 'region', 'precipitation', 'temperature', 'ndvi', 'ndsi', 'floodRiskTarget'];
  fs.writeFileSync(
    csvPath,
    toCsv(
      records.map((r) => ({ ...r, region: String(r.region) })),
      cols
    )
  );

  const result = await runPython('train.py', ['--input', csvPath, '--outdir', OUT_DIR]);

  const batchId = new mongoose.Types.ObjectId().toString();
  const dataVersion = [...new Set(records.map((r) => r.dataVersion))].join(',');

  await ModelRun.updateMany({ isBest: true }, { isBest: false });
  const docs = await ModelRun.insertMany(
    result.models.map((m) => ({
      batchId,
      modelName: m.modelName,
      metrics: m.metrics,
      parameters: m.parameters,
      featureImportance: m.featureImportance,
      dataVersion,
      trainSize: result.trainSize,
      testSize: result.testSize,
      splitDate: result.splitDate,
      isBest: m.modelName === result.best,
      trainedBy: userId || undefined,
    }))
  );

  return {
    batchId,
    best: result.best,
    trainSize: result.trainSize,
    testSize: result.testSize,
    splitDate: result.splitDate,
    usedSynthetic,
    dataVersion,
    models: docs,
  };
}

module.exports = { isModelReady, predictBatch, trainModels };
