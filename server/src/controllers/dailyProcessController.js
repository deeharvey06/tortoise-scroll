import { z } from 'zod';
import DailyProcess from '../models/DailyProcess.js';
import { ownedFilter } from '../utils/ownership.js';
import Account from '../models/Account.js';
import { computeRiskDashboard } from '../services/riskDashboardService.js';
import { syncDailyProcessJournalEntry } from '../services/dailyProcessJournal.js';

const text = (max) => z.string().max(max).default('');
const processSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  premarket: z.object({
    fitToTrade: z.boolean().default(false),
    fitToTradeReason: text(500),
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
  accountId: z.string().optional().nullable(),
});

function completionFor(value) {
  const premarket =
    value.premarket.fitToTrade &&
    value.premarket.timeframeReview &&
    value.premarket.patternsReviewed &&
    value.premarket.newsReviewed;
  const rulesOfEngagement = Object.values(value.rulesOfEngagement).every(
    (item) => item.trim().length > 0
  );
  const riskControls = Object.values(value.riskControls).every(Boolean);
  const postmarket = Object.values(value.postmarket).every(
    (item) => item.trim().length > 0
  );
  return {
    premarket,
    rulesOfEngagement,
    riskControls,
    postmarket,
    complete: premarket && rulesOfEngagement && riskControls && postmarket,
  };
}

const emptyProcess = (date) => ({
  date,
  premarket: {
    fitToTrade: false,
    fitToTradeReason: '',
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
  completion: {
    premarket: false,
    rulesOfEngagement: false,
    riskControls: false,
    postmarket: false,
    complete: false,
  },
});

export async function getDailyProcess(req, res) {
  const date = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .parse(req.query.date);
  const record = await DailyProcess.findOne(ownedFilter(req, { date })).lean();
  if (!record) return res.json(emptyProcess(date));
  res.json({
    ...record,
    completion: record.completion || completionFor(record),
  });
}

export async function saveDailyProcess(req, res) {
  const value = processSchema.parse(req.body);
  let accountId = null;
  if (value.accountId) {
    const account = await Account.findOne(
      ownedFilter(req, { _id: value.accountId })
    );
    if (!account) {
      res.status(404);
      throw new Error('Account not found');
    }
    accountId = account._id;
  }
  const dashboard = await computeRiskDashboard(
    accountId ? String(accountId) : null,
    req.user.id
  );
  const { accountId: _ignored, ...process } = value;
  const record = await DailyProcess.findOneAndUpdate(
    ownedFilter(req, { date: value.date }),
    {
      $set: {
        ...process,
        accountId,
        riskSnapshot: { ...dashboard, syncedAt: new Date().toISOString() },
        completion: completionFor(process),
      },
      $setOnInsert: { userId: req.user.id },
    },
    { upsert: true, new: true, runValidators: true }
  ).lean();
  const journalEntry = await syncDailyProcessJournalEntry(req, record);
  res.json({ ...record, journalEntryId: journalEntry?._id || null });
}

export default { getDailyProcess, saveDailyProcess };
