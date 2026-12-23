import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import DevelopmentPlan from '../src/models/DevelopmentPlan.js';
import {
  listDevelopmentPlans,
  updateDevelopmentPlan,
} from '../src/controllers/developmentPlanController.js';

const originals = [];

function stub(target, key, replacement) {
  originals.push([target, key, target[key]]);
  target[key] = replacement;
}

afterEach(() => {
  for (const [target, key, original] of originals.reverse()) {
    target[key] = original;
  }
  originals.length = 0;
});

test('legacy locked phases are returned as upcoming', async () => {
  const phases = [
    { title: 'Current phase', status: 'current' },
    { title: 'Locked phase', status: 'locked' },
  ];
  stub(DevelopmentPlan.collection, 'indexes', async () => []);
  stub(DevelopmentPlan, 'find', () => ({
    sort: () => ({
      lean: async () => [{ _id: 'plan-1', name: 'Plan', phases }],
    }),
  }));

  const response = {
    json(value) {
      this.value = value;
    },
  };
  await listDevelopmentPlans({ user: { id: 'user-1' } }, response);

  assert.deepEqual(
    response.value[0].phases.map((phase) => phase.status),
    ['current', 'upcoming']
  );
});

test('plan updates normalize legacy locked phase statuses', async () => {
  const planId = '111111111111111111111111';
  const phases = [
    { _id: 'phase-current', title: 'Current phase', status: 'current' },
    { _id: 'phase-locked', title: 'Locked phase', status: 'locked' },
  ];
  let update;
  stub(DevelopmentPlan, 'updateMany', async () => {});
  stub(DevelopmentPlan, 'findOneAndUpdate', (_filter, value) => {
    update = value;
    return { lean: async () => ({ _id: planId, ...value }) };
  });

  const response = {
    json(value) {
      this.value = value;
    },
  };
  await updateDevelopmentPlan(
    {
      params: { id: planId },
      user: { id: '222222222222222222222222' },
      body: { name: 'Plan', active: true, phases },
    },
    response
  );

  assert.deepEqual(
    update.phases.map((phase) => phase.status),
    ['current', 'upcoming']
  );
  assert.deepEqual(
    response.value.phases.map((phase) => phase.status),
    ['current', 'upcoming']
  );
});
