import { describe, expect, it } from 'vitest';
import { isFeatureVisible } from '@/config/features';

describe('feature visibility registry', () => {
  it('keeps development features inaccessible outside ROOT', () => {
    expect(isFeatureVisible('setupLab', 'USER')).toBe(false);
    expect(isFeatureVisible('setupLab', 'ADMIN')).toBe(false);
    expect(isFeatureVisible('setupLab', 'ROOT')).toBe(true);
    expect(isFeatureVisible('evaluationReadiness', 'ADMIN')).toBe(false);
  });

  it('allows administration for ADMIN and ROOT', () => {
    expect(isFeatureVisible('administration', 'USER')).toBe(false);
    expect(isFeatureVisible('administration', 'ADMIN')).toBe(true);
    expect(isFeatureVisible('administration', 'ROOT')).toBe(true);
  });
});
