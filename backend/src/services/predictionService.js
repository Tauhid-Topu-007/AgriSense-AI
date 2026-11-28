import Farm from '../models/Farm.js';
import Prediction from '../models/Prediction.js';
import { AppError } from '../utils/AppError.js';
import { ml } from './mlClient.js';

export async function assertFarmOwner(farmId, userId) {
  if (!farmId) return null;
  const farm = await Farm.findOne({ _id: farmId, owner: userId });
  if (!farm) throw new AppError(404, 'Farm not found'); // same answer for "not yours" -> no id probing
  return farm;
}

export async function runPrediction({ type, userId, farmId, features, explain, batchId }) {
  await assertFarmOwner(farmId, userId);
  const result = await ml.predict(type, features);
  let explanation;
  if (explain && type !== 'fertilizer') {
    const e = await ml.explain(type, features);
    if (e.available) {
      explanation = { method: e.method, topFeatures: e.topFeatures, shapValues: e.shapValues, explainedClass: e.explainedClass };
    }
  }
  const doc = await Prediction.create({
    userId, farmId, predictionType: type, batchId, inputFeatures: features, result, explanation,
    modelVersion: result.modelVersion,
  });
  return doc;
}
