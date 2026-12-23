import i18n from '@/i18n';

export function formatNumber(value, options = {}) {
  if (value === null || value === undefined || value === '') return '—';
  return new Intl.NumberFormat(
    i18n.localePreference || i18n.language || 'en-US',
    options
  ).format(value);
}

export function formatCurrency(value, currency = 'USD', options = {}) {
  if (value === null || value === undefined || value === '') return '—';
  return new Intl.NumberFormat(
    i18n.localePreference || i18n.language || 'en-US',
    { style: 'currency', currency, ...options }
  ).format(value);
}

export function formatDateTime(value, { timezone = 'UTC', ...options } = {}) {
  if (!value) return '—';
  const locale = i18n.localePreference || i18n.language || 'en-US';
  const resolvedTimezone =
    timezone === 'UTC' && i18n.timezonePreference
      ? i18n.timezonePreference
      : timezone;
  const hour12 = i18n.timeFormatPreference === '24h' ? false : undefined;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: resolvedTimezone,
    ...(hour12 === undefined ? {} : { hour12 }),
    ...options,
  }).format(new Date(value));
}
