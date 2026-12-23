import mongoose from 'mongoose';

const { Schema } = mongoose;

const dailyProcessSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: { type: String, required: true },
    accountId: { type: Schema.Types.ObjectId, ref: 'Account', default: null },
    riskSnapshot: { type: Schema.Types.Mixed, default: undefined },
    premarket: {
      fitToTrade: { type: Boolean, default: false },
      fitToTradeReason: { type: String, default: '', maxlength: 500 },
      timeframeReview: { type: Boolean, default: false },
      patternsReviewed: { type: Boolean, default: false },
      newsReviewed: { type: Boolean, default: false },
      marketContext: { type: String, default: '', maxlength: 2000 },
      alwaysIn: { type: String, default: '', maxlength: 500 },
      pullbackDepth: { type: String, default: '', maxlength: 500 },
      keyLevels: { type: String, default: '', maxlength: 2000 },
      bias: {
        type: String,
        enum: ['', 'bullish', 'bearish', 'unclear'],
        default: '',
      },
      invalidation: { type: String, default: '', maxlength: 1000 },
    },
    rulesOfEngagement: {
      allowedSetups: { type: String, default: '', maxlength: 2000 },
      entryTrigger: { type: String, default: '', maxlength: 2000 },
      stopAndManagement: { type: String, default: '', maxlength: 2000 },
      noTradeConditions: { type: String, default: '', maxlength: 2000 },
    },
    riskControls: {
      riskConfirmed: { type: Boolean, default: false },
      dailyLimitConfirmed: { type: Boolean, default: false },
      tradeCountConfirmed: { type: Boolean, default: false },
      sessionEndConfirmed: { type: Boolean, default: false },
      readyToTrade: { type: Boolean, default: false },
    },
    postmarket: {
      marketRead: { type: String, default: '', maxlength: 2000 },
      whatWentRight: { type: String, default: '', maxlength: 2000 },
      whatWentWrong: { type: String, default: '', maxlength: 2000 },
      oneImprovement: { type: String, default: '', maxlength: 1000 },
    },
    completion: {
      premarket: { type: Boolean, default: false },
      rulesOfEngagement: { type: Boolean, default: false },
      riskControls: { type: Boolean, default: false },
      postmarket: { type: Boolean, default: false },
      complete: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

dailyProcessSchema.index({ userId: 1, date: 1 }, { unique: true });

export default mongoose.model('DailyProcess', dailyProcessSchema);
