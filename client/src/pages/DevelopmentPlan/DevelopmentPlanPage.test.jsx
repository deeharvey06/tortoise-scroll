import { render, screen, waitFor } from '@/test/render';
import { expect, it, vi } from 'vitest';
import DevelopmentPlanPage from '@/pages/DevelopmentPlan/DevelopmentPlanPage';
import * as developmentPlanApi from '@/services/developmentPlanService';

vi.mock('@/services/developmentPlanService', () => ({
  fetchDevelopmentPlan: vi.fn(),
  saveDevelopmentPlan: vi.fn(),
}));

it('renders the current phase and the complete eight-phase roadmap', async () => {
  developmentPlanApi.fetchDevelopmentPlan.mockResolvedValue({
    currentPhase: 1,
    phases: Array.from({ length: 8 }, (_, index) => ({
      phaseNumber: index + 1,
      status: index === 0 ? 'current' : 'locked',
      notes: '',
    })),
  });

  render(<DevelopmentPlanPage />);

  expect(await screen.findByRole('heading', { name: 'Development Plan' })).toBeVisible();
  expect(screen.getByText('Phase 1: Operating process')).toBeVisible();
  expect(screen.getByText('Phase 8: Professional development')).toBeVisible();
  await waitFor(() => expect(developmentPlanApi.fetchDevelopmentPlan).toHaveBeenCalled());
});
