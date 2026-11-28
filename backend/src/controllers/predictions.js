import crypto from 'node:crypto';
import { parse } from 'csv-parse/sync';
import Prediction from '../models/Prediction.js';
import { ml } from '../services/mlClient.js';
import { runPrediction } from '../services/predictionService.js';
import { inputSchemas } from '../validators/schemas.js';
import { AppError, asyncHandler } from '../utils/AppError.js';

export const predictOf = (type) =>
  asyncHandler(async (req, res) => {
    const { farmId, features, explain } = req.body;
    const doc = await runPrediction({ type, userId: req.user.id, farmId, features, explain });
    res.status(201).json(doc);
  });

export const history = asyncHandler(async (req, res) => {
  const { type, farmId } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const q = { userId: req.user.id, ...(type ? { predictionType: type } : {}), ...(farmId ? { farmId } : {}) };
  const [items, total] = await Promise.all([
    Prediction.find(q).sort('-createdAt').skip((page - 1) * limit).limit(limit).select('-explanation.shapValues'),
    Prediction.countDocuments(q),
  ]);
  res.json({ items, total, page, limit });
});

export const getPrediction = asyncHandler(async (req, res) => {
  const doc = await Prediction.findOne({ _id: req.params.id, userId: req.user.id });
  if (!doc) throw new AppError(404, 'Prediction not found');
  res.json(doc);
});

export const deletePrediction = asyncHandler(async (req, res) => {
  const doc = await Prediction.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  if (!doc) throw new AppError(404, 'Prediction not found');
  res.status(204).end();
});

// Adds a SHAP explanation to an existing crop/yield prediction.
export const explainPrediction = asyncHandler(async (req, res) => {
  const doc = await Prediction.findOne({ _id: req.params.id, userId: req.user.id });
  if (!doc) throw new AppError(404, 'Prediction not found');
  if (doc.predictionType === 'fertilizer') throw new AppError(400, 'Fertilizer rules are self-explanatory; SHAP does not apply');
  const e = await ml.explain(doc.predictionType, doc.inputFeatures);
  if (!e.available) return res.status(200).json({ available: false, reason: e.reason });
  doc.explanation = { method: e.method, topFeatures: e.topFeatures, shapValues: e.shapValues, explainedClass: e.explainedClass };
  await doc.save();
  res.json(doc);
});

const MAX_ROWS = 500;
const toNumber = (v) => (v === '' || v == null ? undefined : Number.isNaN(Number(v)) ? v : Number(v));

export const batch = asyncHandler(async (req, res) => {
  const type = req.query.type;
  const schema = inputSchemas[type];
  if (!schema) throw new AppError(400, 'Query param "type" must be crop, yield or fertilizer');
  if (!req.file) throw new AppError(400, 'Attach a CSV file in the "file" field');
  let rows;
  try {
    rows = parse(req.file.buffer, { columns: true, skip_empty_lines: true, trim: true, bom: true });
  } catch (e) {
    throw new AppError(400, `CSV could not be parsed: ${e.message}`);
  }
  if (!rows.length) throw new AppError(400, 'CSV file is empty');
  if (rows.length > MAX_ROWS) throw new AppError(400, `Too many rows (max ${MAX_ROWS})`);

  const batchId = crypto.randomUUID();
  const results = [];
  for (const [i, raw] of rows.entries()) {
    const row = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v === '' ? undefined : toNumber(v)]));
    const parsed = schema.safeParse(row);
    if (!parsed.success) {
      results.push({ row: i + 1, status: 'invalid', errors: parsed.error.issues.map((x) => `${x.path.join('.')}: ${x.message}`) });
      continue;
    }
    try {
      const doc = await runPrediction({ type, userId: req.user.id, features: parsed.data, batchId });
      results.push({ row: i + 1, status: 'ok', predictionId: doc._id, result: doc.result });
    } catch (e) {
      results.push({ row: i + 1, status: 'failed', errors: [e.message] });
      if (e.status === 503 || e.status === 502) break; // model/service down: stop early
    }
  }
  const summary = {
    batchId, type, total: rows.length, processed: results.length,
    ok: results.filter((r) => r.status === 'ok').length,
    invalid: results.filter((r) => r.status === 'invalid').length,
    failed: results.filter((r) => r.status === 'failed').length,
  };
  if (req.query.format === 'csv') {
    const esc = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
    const lines = ['row,status,summary'].concat(
      results.map((r) => [r.row, r.status, r.result ? JSON.stringify(r.result) : (r.errors || []).join('; ')].map(esc).join(','))
    );
    res.type('text/csv').attachment(`batch-${batchId}.csv`).send(lines.join('\n'));
    return;
  }
  res.json({ summary, results });
});
