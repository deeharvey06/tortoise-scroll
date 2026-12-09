import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import DailyProcessPage from './DailyProcessPage';
import * as dailyProcessApi from '@/services/dailyProcessService';

vi.mock('@/services/dailyProcessService', () => ({
  fetchDailyProcess: vi.fn(),
  saveDailyProcess: vi.fn(),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <ThemeProvider theme={createTheme()}><DailyProcessPage /></ThemeProvider>
    </MemoryRouter>
  );
}

describe('DailyProcessPage', () => {
  it('loads the preparation, risk, and review workflow', async () => {
    dailyProcessApi.fetchDailyProcess.mockResolvedValue({});
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Premarket & daily review' })).toBeVisible();
    expect(screen.getByText('Premarket preparation')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Rules of engagement' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Risk and readiness' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Post-market review' })).toBeVisible();
    expect(screen.getByLabelText('What went right')).toBeVisible();
    expect(screen.getByLabelText('What went wrong')).toBeVisible();
    expect(screen.getByLabelText('One improvement for next session')).toBeVisible();
  });

  it('saves the edited process', async () => {
    dailyProcessApi.fetchDailyProcess.mockResolvedValue({});
    dailyProcessApi.saveDailyProcess.mockResolvedValue({});
    renderPage();
    await screen.findByRole('heading', { name: 'Premarket & daily review' });
    fireEvent.click(screen.getByLabelText('Timeframes reviewed'));
    fireEvent.click(screen.getByRole('button', { name: 'Save daily process' }));

    await waitFor(() => expect(dailyProcessApi.saveDailyProcess).toHaveBeenCalledWith(expect.objectContaining({
      premarket: expect.objectContaining({ timeframeReview: true }),
    })));
  });
});
