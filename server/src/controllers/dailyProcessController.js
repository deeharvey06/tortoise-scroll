import { z } from 'zod';
import DailyProcess from '../models/DailyProcess.js';
import { ownedFilter } from '../utils/ownership.js';

const text = (max) => z.string().max(max).default('');
const processSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  premarket: z.object({
    timeframeReview: z.boolean(),
    patternsReviewed: z.boolean(),
    newsReviewed: z.boolean(),
    marketContext: text(2000),
    alwaysIn: text(500),
    pullbackDepth: text(500),
    keyLevels: text(2000),
    bias: z.enum(['', 'bullish', 'bearish', 'unclear']),
    invalidation: text(1000),
  }),
  rulesOfEngagement: z.object({
    allowedSetups: text(2000),
    entryTrigger: text(2000),
    stopAndManagement: text(2000),
    noTradeConditions: text(2000),
  }),
  riskControls: z.object({
    riskConfirmed: z.boolean(),
    dailyLimitConfirmed: z.boolean(),
    tradeCountConfirmed: z.boolean(),
    sessionEndConfirmed: z.boolean(),
    readyToTrade: z.boolean(),
  }),
  postmarket: z.object({
    marketRead: text(2000),
    whatWentRight: text(2000),
    whatWentWrong: text(2000),
    oneImprovement: text(1000),
  }),
});

function completionFor(value) {
  const premarket = value.premarket.timeframeReview && value.premarket.patternsReviewed && value.premarket.newsReviewed;
  const rulesOfEngagement = Object.values(value.rulesOfEngagement).every(Boolean);
  const riskControls = Object.values(value.riskControls).every(Boolean);
  const postmarket = Object.values(value.postmarket).every(Boolean);
  return { premarket, rulesOfEngagement, riskControls, postmarket, complete: premarket && rulesOfEngagement && riskControls && postmarket };
}

const emptyProcess = (date) => ({
  date,
  premarket: {
    timeframeReview: false,
    patternsReviewed: false,
    newsReviewed: false,
    marketContext: '',
    alwaysIn: '',
    pullbackDepth: '',
    keyLevels: '',
    bias: '',
    invalidation: '',
  },
  rulesOfEngagement: {
    allowedSetups: '',
    entryTrigger: '',
    stopAndManagement: '',
    noTradeConditions: '',
  },
  riskControls: {
    riskConfirmed: false,
    dailyLimitConfirmed: false,
    tradeCountConfirmed: false,
    sessionEndConfirmed: false,
    readyToTrade: false,
  },
  postmarket: {
    marketRead: '',
    whatWentRight: '',
    whatWentWrong: '',
    oneImprovement: '',
  },
  completion: { premarket: false, rulesOfEngagement: false, riskControls: false, postmarket: false, complete: false },
});

export async function getDailyProcess(req, res) {
  const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(req.query.date);
  const record = await DailyProcess.findOne(ownedFilter(req, { date })).lean();
  if (!record) return res.json(emptyProcess(date));
  res.json({ ...record, completion: record.completion || completionFor(record) });
}

export async function saveDailyProcess(req, res) {
  const value = processSchema.parse(req.body);
  const record = await DailyProcess.findOneAndUpdate(
    ownedFilter(req, { date: value.date }),
    { $set: { ...value, completion: completionFor(value) }, $setOnInsert: { userId: req.user.id } },
    { upsert: true, new: true, runValidators: true }
  ).lean();
  res.json(record);
}

export default { getDailyProcess, saveDailyProcess };
