import { fireEvent, render, screen, waitFor } from '@/test/render';
import { describe, expect, it, vi } from 'vitest';
import EvaluationReadinessPage from './EvaluationReadinessPage';
import * as riskApi from '@/services/riskService';
import * as reportsApi from '@/services/reportsService';

vi.mock('@/services/riskService', () => ({ fetchRiskDashboard: vi.fn() }));
vi.mock('@/services/reportsService', () => ({ fetchReport: vi.fn() }));
vi.mock('@/store/useFilterStore', () => ({
  useFilterParams: () => ({}),
  useFilterStore: () => ({ accountId: null }),
}));

describe('EvaluationReadinessPage', () => {
  it('combines risk, consistency, compliance, and a persisted readiness checklist', async () => {
    riskApi.fetchRiskDashboard.mockResolvedValue({ settings: { maxDailyLoss: 500 }, current: { maxDrawdown: 120, consecutiveLosses: 1 }, warnings: [] });
    reportsApi.fetchReport.mockImplementation((category) => category === 'performance'
      ? Promise.resolve({ summary: { closedTrades: 32, winRate: 58, expectancy: 0.3, maxDrawdown: 120 } })
      : Promise.resolve({ sampleSize: 32, ruleViolations: { violations: 1, violationRate: 3 } }));

    render(<EvaluationReadinessPage />);
    expect(await screen.findByRole('heading', { name: 'Evaluation readiness' })).toBeInTheDocument();
    expect(screen.getByText('32')).toBeInTheDocument();
    expect(screen.getByText('120$')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Risk policy is configured for this account'));
    await waitFor(() => expect(screen.getByLabelText('Risk policy is configured for this account')).toBeChecked());
  });
});
