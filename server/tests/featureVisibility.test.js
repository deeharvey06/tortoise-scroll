import test from 'node:test';
import assert from 'node:assert/strict';
import { isFeatureRoleAllowed } from '../src/config/features.js';

test('server feature visibility enforces ROOT-only development features', () => {
  assert.equal(isFeatureRoleAllowed('knowledge', 'USER'), false);
  assert.equal(isFeatureRoleAllowed('knowledge', 'ADMIN'), false);
  assert.equal(isFeatureRoleAllowed('knowledge', 'ROOT'), true);
  assert.equal(isFeatureRoleAllowed('evaluationReadiness', 'ADMIN'), false);
});

test('server feature visibility allows ADMIN and ROOT administration', () => {
  assert.equal(isFeatureRoleAllowed('administration', 'USER'), false);
  assert.equal(isFeatureRoleAllowed('administration', 'ADMIN'), true);
  assert.equal(isFeatureRoleAllowed('administration', 'ROOT'), true);
});
