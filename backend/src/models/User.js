import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['farmer', 'researcher', 'admin'], default: 'farmer' },
    preferredLanguage: { type: String, default: 'en' },
    isVerified: { type: Boolean, default: false },
    refreshTokenHash: { type: String, select: false },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
