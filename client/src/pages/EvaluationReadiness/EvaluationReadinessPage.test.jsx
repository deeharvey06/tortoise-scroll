import { fireEvent, render, screen, waitFor } from '@/test/render';
import { describe, expect, it, vi } from 'vitest';
import EvaluationReadinessPage from '@/pages/EvaluationReadiness/EvaluationReadinessPage';
import * as readinessApi from '@/services/evaluationReadinessService';

vi.mock('@/services/evaluationReadinessService', () => ({
  fetchEvaluationReadiness: vi.fn(),
  saveEvaluationProfile: vi.fn(),
}));
vi.mock('@/store/useFilterStore', () => ({
  useFilterParams: () => ({}),
  useFilterStore: () => ({ accountId: null }),
}));

describe('EvaluationReadinessPage', () => {
  it('combines risk, consistency, compliance, and a persisted readiness checklist', async () => {
    readinessApi.fetchEvaluationReadiness.mockResolvedValue({
      profiles: [
        {
          _id: 'profile-1',
          name: 'Default evaluation',
          active: true,
          policy: { maxRiskPerTrade: 100 },
          wrapperRules: { maxDailyLoss: 500 },
          checklist: {},
        },
      ],
      activeProfile: {
        _id: 'profile-1',
        name: 'Default evaluation',
        active: true,
        policy: { maxRiskPerTrade: 100 },
        wrapperRules: { maxDailyLoss: 500 },
        checklist: {},
      },
      risk: {
        settings: { maxDailyLoss: 500 },
        current: { maxDrawdown: 120, consecutiveLosses: 1 },
      },
      performance: {
        summary: {
          closedTrades: 32,
          winRate: 58,
          expectancy: 0.3,
          maxDrawdown: 120,
        },
      },
      behavior: {
        sampleSize: 32,
        ruleViolations: { violations: 1, violationRate: 3 },
      },
      complianceHistory: [{ date: '2026-12-09', trades: 32, violations: 1 }],
    });

    render(<EvaluationReadinessPage />);
    expect(
      await screen.findByRole('heading', { name: 'Evaluation readiness' })
    ).toBeInTheDocument();
    expect(screen.getByTestId('kpi-sample-size-value')).toHaveTextContent('32');
    expect(screen.getByTestId('kpi-max-drawdown-value')).toHaveTextContent(
      '120$'
    );
    fireEvent.click(
      screen.getByLabelText('Risk policy is configured for this account')
    );
    await waitFor(() =>
      expect(
        screen.getByLabelText('Risk policy is configured for this account')
      ).toBeChecked()
    );
  });
});
