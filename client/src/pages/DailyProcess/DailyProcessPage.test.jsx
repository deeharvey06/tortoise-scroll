import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import DailyProcessPage from '@/pages/DailyProcess/DailyProcessPage';
import * as dailyProcessApi from '@/services/dailyProcessService';

vi.mock('@/services/dailyProcessService', () => ({
  fetchDailyProcess: vi.fn(),
  saveDailyProcess: vi.fn(),
}));
vi.mock('@/services/riskService', () => ({
  fetchRiskDashboard: vi.fn().mockResolvedValue({
    settings: {
      maxDailyLoss: 500,
      maxWeeklyLoss: 1500,
      maxTradesPerDay: 3,
      maxRiskPerTrade: 100,
      maxConsecutiveLosses: 3,
    },
  }),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <ThemeProvider theme={createTheme()}>
        <DailyProcessPage />
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('DailyProcessPage', () => {
  it('loads the preparation, risk, and review workflow', async () => {
    dailyProcessApi.fetchDailyProcess.mockResolvedValue({});
    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Daily trading readiness' })
    ).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Prepare before the market moves' })
    ).toBeVisible();
    expect(
      screen.getByLabelText('Confirm you are fit to trade today')
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: '2. Ready' }));
    expect(
      screen.getByRole('heading', { name: 'IF/THEN rules' })
    ).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Risk limit policy' })
    ).toBeVisible();
    fireEvent.click(screen.getByRole('tab', { name: '3. Review' }));
    expect(
      screen.getByRole('heading', { name: 'Post-market review' })
    ).toBeVisible();
    expect(screen.getByLabelText('What went right')).toBeVisible();
    expect(screen.getByLabelText('What went wrong')).toBeVisible();
    expect(
      screen.getByLabelText('One improvement for next session')
    ).toBeVisible();
  });

  it('saves the edited process', async () => {
    dailyProcessApi.fetchDailyProcess.mockResolvedValue({});
    dailyProcessApi.saveDailyProcess.mockResolvedValue({});
    renderPage();
    await screen.findByRole('heading', { name: 'Daily trading readiness' });
    fireEvent.click(screen.getByLabelText('Timeframes reviewed'));
    fireEvent.click(screen.getByRole('button', { name: 'Save daily process' }));

    await waitFor(() =>
      expect(dailyProcessApi.saveDailyProcess).toHaveBeenCalledWith(
        expect.objectContaining({
          premarket: expect.objectContaining({ timeframeReview: true }),
        })
      )
    );
  });
});
