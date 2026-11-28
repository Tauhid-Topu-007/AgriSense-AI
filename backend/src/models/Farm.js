import mongoose from 'mongoose';

const farmSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    farmName: { type: String, required: true, trim: true },
    location: {
      division: String,
      district: String,
      upazila: String,
      latitude: Number,
      longitude: Number,
    },
    landArea: Number,
    landUnit: { type: String, default: 'hectare' },
    soilType: String,
    irrigationType: String,
  },
  { timestamps: true }
);

export default mongoose.model('Farm', farmSchema);
