import Farm from '../models/Farm.js';
import SoilRecord from '../models/SoilRecord.js';
import { AppError, asyncHandler } from '../utils/AppError.js';

export const createFarm = asyncHandler(async (req, res) => {
  res.status(201).json(await Farm.create({ ...req.body, owner: req.user.id }));
});
export const listFarms = asyncHandler(async (req, res) => {
  res.json(await Farm.find({ owner: req.user.id }).sort('-createdAt'));
});
export const getFarm = asyncHandler(async (req, res) => {
  const farm = await Farm.findOne({ _id: req.params.id, owner: req.user.id });
  if (!farm) throw new AppError(404, 'Farm not found');
  res.json(farm);
});
export const updateFarm = asyncHandler(async (req, res) => {
  const farm = await Farm.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, req.body, { new: true });
  if (!farm) throw new AppError(404, 'Farm not found');
  res.json(farm);
});
export const deleteFarm = asyncHandler(async (req, res) => {
  const farm = await Farm.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
  if (!farm) throw new AppError(404, 'Farm not found');
  await SoilRecord.deleteMany({ farmId: farm._id });
  res.status(204).end();
});
