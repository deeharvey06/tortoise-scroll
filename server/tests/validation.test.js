import test from 'node:test';
import assert from 'node:assert/strict';

import { loginSchema } from '../src/schemas/auth.schema.js';
import {
  tradeCreateSchema,
  tradeUpdateSchema,
} from '../src/schemas/trade.schema.js';
import Trade from '../src/models/Trade.js';

test('loginSchema rejects empty email/password before business logic', () => {
  const result = loginSchema.safeParse({ email: '', password: '' });

  assert.equal(result.success, false);
});

test('tradeCreateSchema accepts valid trade input and normalizes symbol casing', () => {
  const result = tradeCreateSchema.safeParse({
    accountId: '507f1f77bcf86cd799439011',
    symbol: 'aapl',
    direction: 'long',
    quantity: 100,
    entryPrice: 190,
    exitPrice: 191.5,
    setup: 'Breakout',
    session: 'open',
    takeProfit: 195,
    location: 'VWAP reclaim',
    signalBar: '5m engulfing candle',
    management: 'Scaled out at target.',
    lessonsLearned: 'Wait for confirmation.',
    followedRules: true,
    ruleViolation: false,
  });

  assert.equal(result.success, true);
  assert.equal(result.data.symbol, 'AAPL');
  assert.equal(result.data.takeProfit, 195);
  assert.equal(result.data.location, 'VWAP reclaim');
  assert.equal(result.data.signalBar, '5m engulfing candle');
  assert.equal(result.data.ruleViolation, false);
});

test('tradeUpdateSchema rejects invalid direction values', () => {
  const result = tradeUpdateSchema.safeParse({ direction: 'sideways' });

  assert.equal(result.success, false);
});

test('trade persistence includes the journal checklist fields', () => {
  for (const field of [
    'takeProfit',
    'location',
    'signalBar',
    'management',
    'ruleViolation',
    'lessonsLearned',
  ]) {
    assert.ok(Trade.schema.path(field), `missing Trade field: ${field}`);
  }
  assert.ok(Trade.schema.path('executionChecklist.contextIdentified'));
  assert.ok(Trade.schema.path('executionChecklist.managementPlanned'));
  assert.ok(Trade.schema.path('tradeValidity'));
  assert.ok(Trade.schema.path('hesitation.seconds'));
});

test('trade schema provides a persisted execution checklist default', () => {
  const result = tradeCreateSchema.parse({
    accountId: '507f1f77bcf86cd799439011',
    symbol: 'aapl',
    direction: 'long',
    quantity: 1,
    entryPrice: 100,
  });
  assert.deepEqual(result.executionChecklist, {
    contextIdentified: false,
    scenarioPredicted: false,
    entryTriggerConfirmed: false,
    riskDefined: false,
    managementPlanned: false,
  });
  assert.deepEqual(result.hesitation, {
    occurred: false,
    seconds: null,
    reason: '',
  });
});
