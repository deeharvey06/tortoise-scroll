import { describe, expect, it } from 'vitest';
import {
  NAVIGATION_GROUPS,
  getRouteTitle,
  showsWorkspaceFilters,
} from '@/layout/navigation';

describe('application navigation', () => {
  it('contains only the existing grouped routes', () => {
    expect(NAVIGATION_GROUPS.map((group) => group.label)).toEqual([
      'Overview',
      'Trading',
      'Edge',
      'Tools',
      'Intelligence',
      'System',
    ]);
    expect(
      NAVIGATION_GROUPS.flatMap((group) => group.items.map((item) => item.to))
    ).toEqual([
      '/',
      '/trades',
      '/accounts',
      '/calendar',
      '/journal',
      '/daily-process',
      '/knowledge',
      '/development-plan',
      '/strategies',
      '/playbooks',
      '/reports',
      '/analytics',
      '/replay',
      '/backtesting',
      '/setup-lab',
      '/evaluation-readiness',
      '/risk',
      '/ai-partner',
      '/import',
      '/settings',
      '/security',
      '/administration',
    ]);
  });

  it('restricts Methodology navigation to ROOT', () => {
    const item = NAVIGATION_GROUPS.flatMap((group) => group.items).find(
      (item) => item.to === '/knowledge'
    );
    expect(item.roles).toEqual(['ROOT']);
  });

  it('restricts unfinished development tools to ROOT', () => {
    const items = NAVIGATION_GROUPS.flatMap((group) => group.items);
    expect(items.find((item) => item.to === '/setup-lab').roles).toEqual(['ROOT']);
    expect(items.find((item) => item.to === '/evaluation-readiness').roles).toEqual(['ROOT']);
  });

  it('provides workspace titles for index and detail routes', () => {
    expect(getRouteTitle('/')).toBe('Dashboard');
    expect(getRouteTitle('/trades/123')).toBe('Trade Detail');
    expect(getRouteTitle('/accounts')).toBe('Accounts & Instruments');
    expect(getRouteTitle('/development-plan')).toBe('Development Plan');
    expect(getRouteTitle('/daily-process')).toBe('Daily Process');
    expect(getRouteTitle('/ai-partner')).toBe('Tortoise AI');
    expect(getRouteTitle('/setup-lab')).toBe('Setup Lab');
    expect(getRouteTitle('/administration')).toBe('Administration');
    expect(getRouteTitle('/security')).toBe('Account & Security');
  });

  it('shows workspace filters only on workflows that consume them', () => {
    expect(showsWorkspaceFilters('/')).toBe(true);
    expect(showsWorkspaceFilters('/trades/123')).toBe(true);
    expect(showsWorkspaceFilters('/reports')).toBe(true);
    expect(showsWorkspaceFilters('/knowledge')).toBe(false);
    expect(showsWorkspaceFilters('/settings')).toBe(false);
  });
});
