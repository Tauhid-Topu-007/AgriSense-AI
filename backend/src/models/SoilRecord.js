import mongoose from 'mongoose';

const soilSchema = new mongoose.Schema(
  {
    farmId: { type: mongoose.Schema.Types.ObjectId, ref: 'Farm', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    nutrients: { nitrogen: Number, phosphorus: Number, potassium: Number },
    ph: Number,
    moisture: Number,
    organicCarbon: Number,
    soilTexture: String,
    measurementSource: String,
    measurementDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model('SoilRecord', soilSchema);
