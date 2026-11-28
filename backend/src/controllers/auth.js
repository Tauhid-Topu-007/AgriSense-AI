import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function issueTokens(user) {
  const accessToken = jwt.sign({ role: user.role }, env.jwtSecret, { subject: String(user._id), expiresIn: '15m' });
  const refreshToken = jwt.sign({ role: user.role }, env.jwtRefreshSecret, { subject: String(user._id), expiresIn: '7d' });
  return { accessToken, refreshToken };
}
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, preferredLanguage: u.preferredLanguage });

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, preferredLanguage } = req.body;
  if (await User.exists({ email })) throw new AppError(409, 'Email already registered');
  const user = await User.create({ name, email, role, preferredLanguage, passwordHash: await bcrypt.hash(password, 12) });
  const tokens = issueTokens(user);
  await User.updateOne({ _id: user._id }, { refreshTokenHash: sha(tokens.refreshToken) });
  res.status(201).json({ user: publicUser(user), ...tokens });
});

export const login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+passwordHash');
  const ok = user && (await bcrypt.compare(req.body.password, user.passwordHash));
  if (!ok) throw new AppError(401, 'Invalid email or password');
  const tokens = issueTokens(user);
  await User.updateOne({ _id: user._id }, { refreshTokenHash: sha(tokens.refreshToken) });
  res.json({ user: publicUser(user), ...tokens });
});

export const refresh = asyncHandler(async (req, res) => {
  let payload;
  try { payload = jwt.verify(req.body.refreshToken, env.jwtRefreshSecret); } catch { throw new AppError(401, 'Invalid refresh token'); }
  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user || user.refreshTokenHash !== sha(req.body.refreshToken)) throw new AppError(401, 'Refresh token revoked');
  const tokens = issueTokens(user); // rotation: old refresh token stops working
  await User.updateOne({ _id: user._id }, { refreshTokenHash: sha(tokens.refreshToken) });
  res.json(tokens);
});

export const logout = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $unset: { refreshTokenHash: 1 } });
  res.status(204).end();
});

export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new AppError(404, 'User not found');
  res.json({ user: publicUser(user) });
});
