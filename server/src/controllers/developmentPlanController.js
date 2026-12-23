import { z } from 'zod';
import DevelopmentPlan from '../models/DevelopmentPlan.js';
import { ownedFilter, ownedPayload } from '../utils/ownership.js';

const taskSchema = z.object({
  title: z.string().trim().min(1).max(300),
  complete: z.boolean().default(false),
});

const reviewSchema = z.object({
  at: z.coerce.date(),
  note: z.string().trim().max(4000).default(''),
});

const phaseStatusSchema = z.preprocess(
  (status) => (status === 'locked' ? 'upcoming' : status),
  z.enum(['upcoming', 'current', 'complete', 'archived']).default('upcoming')
);

const phaseSchema = z.object({
  _id: z.string().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(4000).default(''),
  objectives: z.array(z.string().max(1000)).default([]),
  learningObjectives: z.array(z.string().max(1000)).default([]),
  tasks: z.array(taskSchema).default([]),
  milestones: z.array(z.string().max(1000)).default([]),
  completionCriteria: z.array(z.string().max(1000)).default([]),
  status: phaseStatusSchema,
  startDate: z.coerce.date().nullable().optional(),
  targetDate: z.coerce.date().nullable().optional(),
  completedAt: z.coerce.date().nullable().optional(),
  notes: z.string().max(4000).default(''),
  lessonsLearned: z.string().max(4000).default(''),
  reviewHistory: z.array(reviewSchema).default([]),
  sortOrder: z.number().int().min(0).default(0),
});

const planSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().max(4000).default(''),
  status: z.enum(['active', 'completed', 'archived']).default('active'),
  active: z.boolean().default(true),
  phases: z.array(phaseSchema).default([]),
  currentPhaseId: z.string().nullable().optional(),
});

const LEGACY_PHASES = [
  [
    'Operating process',
    'Build a repeatable premarket, trading, and post-session routine.',
  ],
  [
    'Market context',
    'Classify trend, range, breakout, reversal, and transition conditions.',
  ],
  ['Primary setup', 'Specialize in repeatable primary setups.'],
  [
    'Execution and management',
    'Execute valid setups and manage them according to the written plan.',
  ],
  [
    'Ranges and failed breakouts',
    'Recognize range transitions and failed breakouts.',
  ],
  ['The open', 'Study opening reversals and breakouts.'],
  [
    'Evaluation readiness',
    'Demonstrate stable execution, risk compliance, and journaling.',
  ],
  [
    'Professional development',
    'Expand complexity only after the core process is repeatable.',
  ],
];

async function ensureMultiplePlanIndex() {
  try {
    const indexes = await DevelopmentPlan.collection.indexes();
    const legacyUnique = indexes.find(
      (index) => index.name === 'userId_1' && index.unique
    );
    if (legacyUnique) await DevelopmentPlan.collection.dropIndex('userId_1');
  } catch (error) {
    if (error?.codeName !== 'NamespaceNotFound') throw error;
  }
}

async function normalizeLegacyPlan(req, plan) {
  if (plan.name) {
    return {
      ...plan,
      phases: (plan.phases || []).map((phase) => ({
        ...phase,
        status: phase.status === 'locked' ? 'upcoming' : phase.status,
      })),
    };
  }
  const legacy = plan.legacyPhases || plan.phases || [];
  const current = plan.legacyCurrentPhase || plan.currentPhase || 1;
  const phases = LEGACY_PHASES.map(([title, description], index) => {
    const saved = legacy.find((phase) => phase.phaseNumber === index + 1) || {};
    return {
      title,
      description,
      objectives: [],
      learningObjectives: [],
      tasks: [],
      milestones: [],
      completionCriteria: [],
      status:
        saved.status === 'complete'
          ? 'complete'
          : index + 1 === current
            ? 'current'
            : 'upcoming',
      startDate: null,
      targetDate: null,
      completedAt: saved.status === 'complete' ? plan.updatedAt : null,
      notes: saved.notes || '',
      lessonsLearned: '',
      reviewHistory: [],
      sortOrder: index,
    };
  });
  const created = await DevelopmentPlan.findOneAndUpdate(
    ownedFilter(req, { _id: plan._id }),
    ownedPayload(req, {
      name: 'My Development Plan',
      description: 'Migrated from the original fixed development roadmap.',
      status: 'active',
      active: true,
      phases,
    }),
    { new: true, runValidators: true }
  ).lean();
  return created;
}

export async function listDevelopmentPlans(req, res) {
  await ensureMultiplePlanIndex();
  const existing = await DevelopmentPlan.find(ownedFilter(req))
    .sort({ active: -1, createdAt: -1 })
    .lean();
  const plans = await Promise.all(
    existing.map((plan) => normalizeLegacyPlan(req, plan))
  );
  res.json(plans);
}

export async function getDevelopmentPlan(req, res) {
  let plan = await DevelopmentPlan.findOne(
    ownedFilter(req, { _id: req.params.id })
  ).lean();
  if (!plan) {
    res.status(404);
    throw new Error('Development plan not found');
  }
  plan = await normalizeLegacyPlan(req, plan);
  res.json(plan);
}

export async function createDevelopmentPlan(req, res) {
  await ensureMultiplePlanIndex();
  const value = planSchema.parse(req.body);
  if (value.active) {
    await DevelopmentPlan.updateMany(ownedFilter(req, { active: true }), {
      $set: { active: false },
    });
  }
  const plan = await DevelopmentPlan.create(ownedPayload(req, value));
  const currentPhase = plan.phases.find((phase) => phase.status === 'current');
  if (currentPhase && !plan.currentPhaseId) {
    plan.currentPhaseId = currentPhase._id;
    await plan.save();
  }
  res.status(201).json(plan);
}

export async function updateDevelopmentPlan(req, res) {
  const value = planSchema.parse(req.body);
  if (value.active) {
    await DevelopmentPlan.updateMany(
      ownedFilter(req, { active: true, _id: { $ne: req.params.id } }),
      { $set: { active: false } }
    );
  }
  const currentPhase = value.phases.find((phase) => phase.status === 'current');
  const phases = value.phases.map((phase, index) => ({
    ...phase,
    sortOrder: index,
  }));
  const plan = await DevelopmentPlan.findOneAndUpdate(
    ownedFilter(req, { _id: req.params.id }),
    ownedPayload(req, {
      ...value,
      phases,
      currentPhaseId: currentPhase?._id || null,
    }),
    { new: true, runValidators: true }
  ).lean();
  if (!plan) {
    res.status(404);
    throw new Error('Development plan not found');
  }
  res.json(plan);
}

export async function archiveDevelopmentPlan(req, res) {
  const plan = await DevelopmentPlan.findOneAndUpdate(
    ownedFilter(req, { _id: req.params.id }),
    { $set: { status: 'archived', active: false } },
    { new: true, runValidators: true }
  ).lean();
  if (!plan) {
    res.status(404);
    throw new Error('Development plan not found');
  }
  res.json(plan);
}

export async function saveDevelopmentPlan(req, res) {
  const existing = await DevelopmentPlan.findOne(ownedFilter(req))
    .sort({ createdAt: 1 })
    .lean();
  if (existing) {
    const normalized = await normalizeLegacyPlan(req, existing);
    const legacyPhases = Array.isArray(req.body?.phases) ? req.body.phases : [];
    const phases = (normalized.phases || []).map((phase, index) => {
      const legacy = legacyPhases.find(
        (item) => item.phaseNumber === index + 1
      );
      if (!legacy) return phase;
      return {
        ...phase,
        notes: legacy.notes || phase.notes || '',
        status:
          legacy.status === 'complete'
            ? 'complete'
            : legacy.status === 'current'
              ? 'current'
              : phase.status,
      };
    });
    const plan = await DevelopmentPlan.findOneAndUpdate(
      ownedFilter(req, { _id: normalized._id }),
      ownedPayload(req, { ...normalized, phases }),
      { new: true, runValidators: true }
    ).lean();
    return res.json(plan);
  }
  req.body = {
    name: 'My Development Plan',
    description: 'Migrated from the original fixed development roadmap.',
    status: 'active',
    active: true,
    phases: LEGACY_PHASES.map(([title, description], index) => ({
      title,
      description,
      objectives: [],
      learningObjectives: [],
      tasks: [],
      milestones: [],
      completionCriteria: [],
      status: index === 0 ? 'current' : 'upcoming',
      notes: '',
      lessonsLearned: '',
      reviewHistory: [],
      sortOrder: index,
    })),
  };
  return createDevelopmentPlan(req, res);
}

export default {
  listDevelopmentPlans,
  getDevelopmentPlan,
  createDevelopmentPlan,
  updateDevelopmentPlan,
  archiveDevelopmentPlan,
  saveDevelopmentPlan,
};
