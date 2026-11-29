export const SCREENSHOT_PHASES = [
  'before-entry',
  'after-exit',
  'missed-setup',
];

export function getScreenshotRequirements(trade) {
  const phases = new Set(
    (trade.screenshots || []).map((screenshot) => screenshot.phase)
  );
  const required = ['before-entry', 'after-exit'];
  if (trade.missedOpportunity) required.push('missed-setup');

  return {
    complete: required.every((phase) => phases.has(phase)),
    required,
    uploaded: [...phases].filter((phase) => SCREENSHOT_PHASES.includes(phase)),
    missing: required.filter((phase) => !phases.has(phase)),
  };
}

export default { SCREENSHOT_PHASES, getScreenshotRequirements };
