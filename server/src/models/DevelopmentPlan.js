import mongoose from 'mongoose';

const { Schema } = mongoose;

const phaseSchema = new Schema(
  {
    phaseNumber: { type: Number, required: true, min: 1, max: 8 },
    status: {
      type: String,
      enum: ['locked', 'current', 'complete'],
      default: 'locked',
    },
    notes: { type: String, default: '', maxlength: 4000 },
  },
  { _id: false }
);

const developmentPlanSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    currentPhase: { type: Number, required: true, min: 1, max: 8, default: 1 },
    phases: { type: [phaseSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('DevelopmentPlan', developmentPlanSchema);
