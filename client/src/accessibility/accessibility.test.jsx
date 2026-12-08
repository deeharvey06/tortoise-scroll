import { render } from '@/test/render';
import { expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { ThemeProvider } from '@mui/material/styles';
import { createTortoiseTheme } from '@/theme/theme';
import MetricCard from '@/components/ui/MetricCard';
import ProfitLossValue from '@/components/ui/ProfitLossValue';
import PrivacyModeToggle from '@/components/PrivacyModeToggle';

it('keeps shared financial and privacy controls free of automated a11y violations', async () => {
  const { container } = render(
    <ThemeProvider theme={createTortoiseTheme('dark')}>
      <MetricCard label='Net P&L' value='$125.00' />
      <ProfitLossValue value={125} />
      <PrivacyModeToggle />
    </ThemeProvider>
  );

  const results = await axe(container);
  expect(results.violations).toEqual([]);
});
