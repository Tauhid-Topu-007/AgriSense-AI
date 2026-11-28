import { assertFarmOwner } from '../services/predictionService.js';
import SoilRecord from '../models/SoilRecord.js';
import { AppError, asyncHandler } from '../utils/AppError.js';

export const createSoil = asyncHandler(async (req, res) => {
  await assertFarmOwner(req.body.farmId, req.user.id);
  res.status(201).json(await SoilRecord.create({ ...req.body, userId: req.user.id }));
});
export const soilHistory = asyncHandler(async (req, res) => {
  await assertFarmOwner(req.params.farmId, req.user.id);
  res.json(await SoilRecord.find({ farmId: req.params.farmId, userId: req.user.id }).sort('-measurementDate'));
});
export const getSoil = asyncHandler(async (req, res) => {
  const rec = await SoilRecord.findOne({ _id: req.params.id, userId: req.user.id });
  if (!rec) throw new AppError(404, 'Soil record not found');
  res.json(rec);
});
export const updateSoil = asyncHandler(async (req, res) => {
  const { farmId, ...rest } = req.body; // a record cannot be moved to another farm
  const rec = await SoilRecord.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, rest, { new: true });
  if (!rec) throw new AppError(404, 'Soil record not found');
  res.json(rec);
});
