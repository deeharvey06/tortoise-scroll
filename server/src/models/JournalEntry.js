import mongoose from 'mongoose';

const chartReviewSchema = new mongoose.Schema(
  {
    wentWell: { type: String, default: '' },
    wentPoorly: { type: String, default: '' },
    bestTrade: { type: String, default: '' },
    worstTrade: { type: String, default: '' },
    mistakes: { type: String, default: '' },
    followedPlan: { type: String, default: '' },
    changeTomorrow: { type: String, default: '' },
  },
  { _id: false }
);

const screenshotSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    caption: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

const journalEntrySchema = new mongoose.Schema(
  {
    sourceType: { type: String, enum: ['daily-process'], default: undefined },
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DailyProcess',
      default: undefined,
      index: true,
      sparse: true,
    },
    preparation: { type: mongoose.Schema.Types.Mixed, default: undefined },
    chartReview: { type: chartReviewSchema, default: undefined },
    screenshots: { type: [screenshotSchema], default: [] },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Account',
      default: null,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'pre-market',
        'daily',
        'post-market',
        'chart-review',
        'weekly',
        'monthly',
        'freeform',
      ],
      required: true,
      index: true,
    },
    date: { type: Date, required: true, index: true }, // the trading day/period this entry covers
    title: { type: String, default: '' },
    content: { type: String, default: '' }, // plain text / markdown
    relatedTrades: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Trade' }],
  },
  { timestamps: true }
);

journalEntrySchema.index({ userId: 1, type: 1, date: -1 });
journalEntrySchema.index(
  { userId: 1, sourceType: 1, sourceId: 1 },
  { unique: true, sparse: true }
);

export default mongoose.model('JournalEntry', journalEntrySchema);
