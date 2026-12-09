import { z } from 'zod';
import DevelopmentPlan from '../models/DevelopmentPlan.js';
import { ownedFilter } from '../utils/ownership.js';

const phaseSchema = z.object({
  phaseNumber: z.number().int().min(1).max(8),
  status: z.enum(['locked', 'current', 'complete']),
  notes: z.string().max(4000).default(''),
});

const planSchema = z.object({
  currentPhase: z.number().int().min(1).max(8),
  phases: z.array(phaseSchema).length(8),
});

function defaultPhases() {
  return Array.from({ length: 8 }, (_, index) => ({
    phaseNumber: index + 1,
    status: index === 0 ? 'current' : 'locked',
    notes: '',
  }));
}

export async function getDevelopmentPlan(req, res) {
  const plan = await DevelopmentPlan.findOne(ownedFilter(req)).lean();
  res.json(
    plan || {
      currentPhase: 1,
      phases: defaultPhases(),
    }
  );
}

export async function saveDevelopmentPlan(req, res) {
  const value = planSchema.parse(req.body);
  const current = value.phases.find(
    (phase) => phase.phaseNumber === value.currentPhase
  );
  if (!current || current.status !== 'current') {
    res.status(400);
    throw new Error('The selected current phase must have current status');
  }

  const phases = value.phases.map((phase) => ({
    ...phase,
    notes: phase.notes.trim(),
  }));
  const plan = await DevelopmentPlan.findOneAndUpdate(
    ownedFilter(req),
    { currentPhase: value.currentPhase, phases, $setOnInsert: { userId: req.user.id } },
    { upsert: true, new: true, runValidators: true }
  ).lean();
  res.json(plan);
}

export default { getDevelopmentPlan, saveDevelopmentPlan };
