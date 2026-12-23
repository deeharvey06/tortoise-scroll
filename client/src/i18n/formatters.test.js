import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
} from '@/i18n/formatters';

describe('localized financial and date formatters', () => {
  it('changes presentation without changing numeric meaning', async () => {
    await i18n.changeLanguage('de-DE');
    expect(formatNumber(1234.56)).toBe('1.234,56');
    expect(formatCurrency(1234.56, 'USD')).toContain('1.234,56');
    await i18n.changeLanguage('en-US');
  });

  it('formats timestamps at the presentation boundary and preserves invalid empties', async () => {
    await i18n.changeLanguage('en-US');
    expect(
      formatDateTime('2026-12-09T20:00:00Z', { timezone: 'UTC' })
    ).toContain('Dec 9, 2026');
    expect(formatDateTime(null)).toBe('—');
  });
});
