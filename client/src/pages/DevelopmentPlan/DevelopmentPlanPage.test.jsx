import { render, screen, waitFor } from '@/test/render';
import { expect, it, vi } from 'vitest';
import DevelopmentPlanPage from '@/pages/DevelopmentPlan/DevelopmentPlanPage';
import * as developmentPlanApi from '@/services/developmentPlanService';

vi.mock('@/services/developmentPlanService', () => ({
  fetchDevelopmentPlan: vi.fn(),
  fetchDevelopmentPlans: vi.fn(),
  saveDevelopmentPlan: vi.fn(),
  createDevelopmentPlan: vi.fn(),
  updateDevelopmentPlan: vi.fn(),
  archiveDevelopmentPlan: vi.fn(),
}));

it('renders multiple plans and their flexible phases', async () => {
  developmentPlanApi.fetchDevelopmentPlans.mockResolvedValue([
    {
      _id: 'plan-1',
      name: 'Execution improvement',
      description: 'Improve trade execution',
      status: 'active',
      active: true,
      phases: [
        { _id: 'phase-1', title: 'Operating process', description: 'Build a routine', status: 'current', sortOrder: 0 },
        { _id: 'phase-2', title: 'Risk discipline', description: 'Reduce risk violations', status: 'upcoming', sortOrder: 1 },
      ],
    },
  ]);

  render(<DevelopmentPlanPage />);

  expect(await screen.findByRole('heading', { name: 'Development Plan' })).toBeVisible();
  expect(screen.getAllByText('Execution improvement').length).toBeGreaterThan(0);
  expect(screen.getByText('Operating process')).toBeVisible();
  expect(screen.getByText('Risk discipline')).toBeVisible();
  await waitFor(() => expect(developmentPlanApi.fetchDevelopmentPlans).toHaveBeenCalled());
});
