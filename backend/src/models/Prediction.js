import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    farmId: { type: mongoose.Schema.Types.ObjectId, ref: 'Farm' },
    predictionType: { type: String, enum: ['crop', 'yield', 'fertilizer'], required: true, index: true },
    batchId: { type: String, index: true },
    inputFeatures: { type: Object, required: true },
    result: { type: Object, required: true },
    explanation: {
      method: String,
      topFeatures: Array,
      shapValues: Array,
      explainedClass: String,
    },
    modelVersion: String,
  },
  { timestamps: true }
);

export default mongoose.model('Prediction', predictionSchema);
