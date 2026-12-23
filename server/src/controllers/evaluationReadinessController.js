import { z } from 'zod';
import Account from '../models/Account.js';
import EvaluationProfile from '../models/EvaluationProfile.js';
import * as analyticsService from '../services/analyticsService.js';
import { computeRiskDashboard } from '../services/riskDashboardService.js';
import { ownedFilter } from '../utils/ownership.js';

const limits = z
  .object({
    maxDailyLoss: z.number().nullable().optional(),
    maxWeeklyLoss: z.number().nullable().optional(),
    maxOverallDrawdown: z.number().nullable().optional(),
    maxPositionSize: z.number().nullable().optional(),
    maxTradesPerDay: z.number().nullable().optional(),
    maxConsecutiveLosses: z.number().nullable().optional(),
    maxRiskPerTrade: z.number().nullable().optional(),
  })
  .strict();

const profileSchema = z
  .object({
    id: z.string().optional(),
    accountId: z.string().nullable().optional(),
    name: z.string().trim().min(1).max(80),
    active: z.boolean().optional(),
    policy: limits.default({}),
    wrapperRules: limits.default({}),
    checklist: z
      .object({
        policy: z.boolean().optional(),
        wrapper: z.boolean().optional(),
        drawdown: z.boolean().optional(),
        consistency: z.boolean().optional(),
        compliance: z.boolean().optional(),
      })
      .default({}),
  })
  .strict();

function accountFilter(accountId, userId) {
  return { userId, ...(accountId ? { accountId } : { accountId: null }) };
}

export async function getEvaluationReadiness(req, res) {
  const accountId = req.query.accountId || null;
  if (
    accountId &&
    !(await Account.exists(ownedFilter(req, { _id: accountId })))
  ) {
    res.status(404);
    throw new Error('Account not found');
  }
  const [profiles, risk, performance] = await Promise.all([
    EvaluationProfile.find(
      ownedFilter(req, accountFilter(accountId, req.user.id))
    )
      .sort({ active: -1, updatedAt: -1 })
      .lean(),
    computeRiskDashboard(accountId, req.user.id),
    analyticsService.getPerformanceAnalytics({
      userId: req.user.id,
      ...(accountId ? { accountId } : {}),
    }),
  ]);
  const trades = analyticsService.closedOnly(
    await analyticsService.getFilteredTrades({
      userId: req.user.id,
      ...(accountId ? { accountId } : {}),
    })
  );
  const history = {};
  for (const trade of trades) {
    const day = new Date(trade.entryTime || trade.createdAt)
      .toISOString()
      .slice(0, 10);
    history[day] ||= { date: day, trades: 0, violations: 0 };
    history[day].trades += 1;
    if (trade.ruleViolation === true) history[day].violations += 1;
  }
  const behavior = {
    sampleSize: trades.length,
    ruleViolations: analyticsService.computeRuleViolations(trades),
  };
  res.json({
    profiles,
    activeProfile:
      profiles.find((profile) => profile.active) || profiles[0] || null,
    risk,
    performance,
    behavior,
    complianceHistory: Object.values(history).sort((a, b) =>
      b.date.localeCompare(a.date)
    ),
  });
}

export async function saveEvaluationProfile(req, res) {
  const value = profileSchema.parse(req.body);
  const accountId = value.accountId || null;
  if (
    accountId &&
    !(await Account.exists(ownedFilter(req, { _id: accountId })))
  ) {
    res.status(404);
    throw new Error('Account not found');
  }
  const filter = value.id
    ? ownedFilter(req, { _id: value.id })
    : ownedFilter(req, { accountId, name: value.name });
  const { id: _id, ...payload } = value;
  const profile = await EvaluationProfile.findOneAndUpdate(
    filter,
    { ...payload, userId: req.user.id, accountId },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).lean();
  res.json(profile);
}

export default { getEvaluationReadiness, saveEvaluationProfile };
