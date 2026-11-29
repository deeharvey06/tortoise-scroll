import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getScreenshotRequirements,
  SCREENSHOT_PHASES,
} from '../src/services/screenshotRequirements.js';

test('every trade requires before-entry and after-exit screenshots', () => {
  const status = getScreenshotRequirements({
    screenshots: [{ phase: 'before-entry' }],
    missedOpportunity: false,
  });

  assert.deepEqual(status.required, ['before-entry', 'after-exit']);
  assert.deepEqual(status.missing, ['after-exit']);
  assert.equal(status.complete, false);
});

test('missed opportunities additionally require a missed-setup screenshot', () => {
  const status = getScreenshotRequirements({
    screenshots: [
      { phase: 'before-entry' },
      { phase: 'after-exit' },
      { phase: 'missed-setup' },
    ],
    missedOpportunity: true,
  });

  assert.deepEqual(status.required, SCREENSHOT_PHASES);
  assert.deepEqual(status.missing, []);
  assert.equal(status.complete, true);
});
