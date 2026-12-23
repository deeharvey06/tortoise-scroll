import { fireEvent, render, screen, waitFor } from '@/test/render';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import SetupLabPage from '@/pages/SetupLab/SetupLabPage';
import * as analyticsApi from '@/services/analyticsService';

vi.mock('@/services/analyticsService', () => ({ fetchDashboard: vi.fn() }));

describe('SetupLabPage', () => {
  it('runs a setup test and reports sample-aware results', async () => {
    analyticsApi.fetchDashboard.mockResolvedValue({
      summary: {
        closedTrades: 12,
        winRate: 58,
        expectancy: 0.42,
        avgR: 0.42,
        profitFactor: 1.4,
        netPnL: 504,
      },
      bySession: [
        {
          key: 'open',
          label: 'open',
          count: 12,
          winRate: 58,
          avgR: 0.42,
          netPnL: 504,
        },
      ],
    });
    render(
      <ThemeProvider theme={createTheme()}>
        <SetupLabPage />
      </ThemeProvider>
    );
    fireEvent.change(screen.getByLabelText('Setup label'), {
      target: { value: 'H2 pullback' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Run setup test' }));
    await waitFor(() =>
      expect(analyticsApi.fetchDashboard).toHaveBeenCalledWith(
        expect.objectContaining({ setup: 'H2 pullback' })
      )
    );
    expect(await screen.findByText('H2 pullback test results')).toBeVisible();
    expect(screen.getByText(/Only 12 closed trades/)).toBeVisible();
    expect(screen.getByText('open')).toBeVisible();
  });
});
