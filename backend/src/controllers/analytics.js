import mongoose from 'mongoose';
import Farm from '../models/Farm.js';
import Prediction from '../models/Prediction.js';
import SoilRecord from '../models/SoilRecord.js';
import { ml } from '../services/mlClient.js';
import { asyncHandler } from '../utils/AppError.js';

const uid = (req) => new mongoose.Types.ObjectId(req.user.id);

export const overview = asyncHandler(async (req, res) => {
  const userId = uid(req);
  const [farms, soilRecords, byType, recent] = await Promise.all([
    Farm.countDocuments({ owner: userId }),
    SoilRecord.countDocuments({ userId }),
    Prediction.aggregate([{ $match: { userId } }, { $group: { _id: '$predictionType', count: { $sum: 1 } } }]),
    Prediction.find({ userId }).sort('-createdAt').limit(5).select('predictionType result modelVersion createdAt'),
  ]);
  res.json({ farms, soilRecords, predictionsByType: Object.fromEntries(byType.map((b) => [b._id, b.count])), recent });
});

export const crops = asyncHandler(async (req, res) => {
  const data = await Prediction.aggregate([
    { $match: { userId: uid(req), predictionType: 'crop' } },
    { $group: { _id: '$result.recommendedCrop', count: { $sum: 1 } } },
    { $sort: { count: -1 } }, { $limit: 15 },
  ]);
  res.json(data.map((d) => ({ crop: d._id, count: d.count })));
});

export const yields = asyncHandler(async (req, res) => {
  const data = await Prediction.aggregate([
    { $match: { userId: uid(req), predictionType: 'yield' } },
    { $group: { _id: { crop: '$inputFeatures.crop', year: '$inputFeatures.year' }, avgYield: { $avg: '$result.estimatedYield' }, n: { $sum: 1 } } },
    { $sort: { '_id.year': 1 } },
  ]);
  res.json(data.map((d) => ({ crop: d._id.crop, year: d._id.year, avgYield: d.avgYield, n: d.n })));
});

export const soil = asyncHandler(async (req, res) => {
  const data = await SoilRecord.aggregate([
    { $match: { userId: uid(req) } },
    { $group: { _id: null, avgN: { $avg: '$nutrients.nitrogen' }, avgP: { $avg: '$nutrients.phosphorus' },
                avgK: { $avg: '$nutrients.potassium' }, avgPh: { $avg: '$ph' }, records: { $sum: 1 } } },
  ]);
  res.json(data[0] ? { ...data[0], _id: undefined } : { records: 0 });
});

export const models = asyncHandler(async (_req, res) => res.json(await ml.models()));
