import mongoose from 'mongoose';

const { Schema } = mongoose;

const limitsSchema = new Schema(
  {
    maxDailyLoss: { type: Number, default: null },
    maxWeeklyLoss: { type: Number, default: null },
    maxOverallDrawdown: { type: Number, default: null },
    maxPositionSize: { type: Number, default: null },
    maxTradesPerDay: { type: Number, default: null },
    maxConsecutiveLosses: { type: Number, default: null },
    maxRiskPerTrade: { type: Number, default: null },
  },
  { _id: false }
);

const checklistSchema = new Schema(
  {
    policy: { type: Boolean, default: false },
    wrapper: { type: Boolean, default: false },
    drawdown: { type: Boolean, default: false },
    consistency: { type: Boolean, default: false },
    compliance: { type: Boolean, default: false },
  },
  { _id: false }
);

const evaluationProfileSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    accountId: { type: Schema.Types.ObjectId, ref: 'Account', default: null },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    active: { type: Boolean, default: true },
    policy: { type: limitsSchema, default: () => ({}) },
    wrapperRules: { type: limitsSchema, default: () => ({}) },
    checklist: { type: checklistSchema, default: () => ({}) },
  },
  { timestamps: true }
);

evaluationProfileSchema.index(
  { userId: 1, accountId: 1, name: 1 },
  { unique: true }
);

export default mongoose.model('EvaluationProfile', evaluationProfileSchema);
