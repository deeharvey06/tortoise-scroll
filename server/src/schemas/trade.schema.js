import { z } from 'zod';

const objectIdPattern = /^[a-fA-F0-9]{24}$/;

export const tradeBaseSchema = z.object({
  accountId: z.string().regex(objectIdPattern, 'Invalid accountId'),
  symbol: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .transform((value) => value.toUpperCase()),
  direction: z.enum(['long', 'short']),
  quantity: z.number().positive(),
  entryPrice: z.number().nonnegative(),
  exitPrice: z.number().nonnegative().nullable().optional(),
  entryTime: z.string().datetime().optional(),
  exitTime: z.string().datetime().nullable().optional(),
  stopLoss: z.number().nonnegative().nullable().optional(),
  takeProfit: z.number().nonnegative().nullable().optional(),
  riskAmount: z.number().nonnegative().nullable().optional(),
  setup: z.string().trim().max(80).optional().default(''),
  location: z.string().trim().max(120).optional().default(''),
  signalBar: z.string().trim().max(120).optional().default(''),
  session: z.string().trim().max(40).optional().default(''),
  tags: z.array(z.string().trim()).optional().default([]),
  notes: z.string().optional().default(''),
  marketCondition: z.string().optional().default(''),
  entryReason: z.string().optional().default(''),
  exitReason: z.string().optional().default(''),
  management: z.string().optional().default(''),
  lessonsLearned: z.string().optional().default(''),
  executionChecklist: z
    .object({
      contextIdentified: z.boolean().default(false),
      scenarioPredicted: z.boolean().default(false),
      entryTriggerConfirmed: z.boolean().default(false),
      riskDefined: z.boolean().default(false),
      managementPlanned: z.boolean().default(false),
    })
    .optional()
    .default({
      contextIdentified: false,
      scenarioPredicted: false,
      entryTriggerConfirmed: false,
      riskDefined: false,
      managementPlanned: false,
    }),
  tradeValidity: z
    .enum(['', 'valid', 'invalid', 'missed'])
    .optional()
    .default(''),
  hesitation: z
    .object({
      occurred: z.boolean().default(false),
      seconds: z.number().nonnegative().nullable().default(null),
      reason: z.string().max(1000).default(''),
    })
    .optional()
    .default({ occurred: false, seconds: null, reason: '' }),
  emotion: z.array(z.string()).optional().default([]),
  followedRules: z.boolean().nullable().optional(),
  ruleViolation: z.boolean().nullable().optional(),
  followedPlan: z.boolean().optional(),
});

export const tradeCreateSchema = tradeBaseSchema;

export const tradeUpdateSchema = tradeBaseSchema.partial();

export default { tradeBaseSchema, tradeCreateSchema, tradeUpdateSchema };
