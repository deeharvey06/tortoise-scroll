import { fireEvent, render, screen } from '@/test/render';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { ThemeProvider } from '@mui/material/styles';
import { createTortoiseTheme } from '@/theme/theme';
import EvaluationReadinessPage from '@/pages/EvaluationReadiness/EvaluationReadinessPage';
import * as readinessApi from '@/services/evaluationReadinessService';
import ConfirmationDialog from '@/components/ui/ConfirmationDialog';

vi.mock('@/services/evaluationReadinessService', () => ({
  fetchEvaluationReadiness: vi.fn(),
  saveEvaluationProfile: vi.fn(),
}));

vi.mock('@/store/useFilterStore', () => ({
  useFilterParams: () => ({}),
  useFilterStore: () => ({ accountId: null }),
}));

const payload = {
  profiles: [
    {
      _id: 'profile-1',
      name: 'Evaluation account',
      active: true,
      policy: {},
      wrapperRules: {},
      checklist: {},
    },
  ],
  activeProfile: {
    _id: 'profile-1',
    name: 'Evaluation account',
    active: true,
    policy: {},
    wrapperRules: {},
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
};

function renderPage(mode = 'light') {
  return render(
    <ThemeProvider theme={createTortoiseTheme(mode)}>
      <EvaluationReadinessPage />
    </ThemeProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  readinessApi.fetchEvaluationReadiness.mockResolvedValue(payload);
  readinessApi.saveEvaluationProfile.mockResolvedValue(payload.activeProfile);
});

let canvasContext;
beforeAll(() => {
  canvasContext = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation(() => ({ measureText: () => ({ width: 0 }) }));
});
afterAll(() => canvasContext.mockRestore());

describe('Evaluation Readiness accessibility and responsive baseline', () => {
  it.each(['light', 'dark'])(
    'has no axe violations in the %s theme',
    async (mode) => {
      const { container } = renderPage(mode);
      await screen.findByRole('heading', { name: 'Evaluation readiness' });
      expect((await axe(container)).violations).toEqual([]);
    }
  );

  it('exposes keyboard-operable controls and non-visual compliance data', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole('heading', { name: 'Evaluation readiness' });

    expect(
      screen.getByRole('table', { name: 'Rule compliance history' })
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Risk policy is configured for this account')
    ).toBeInTheDocument();
    const nameInput = screen.getByLabelText('New profile name');
    await user.click(nameInput);
    await user.keyboard('Replay policy');
    expect(nameInput).toHaveValue('Replay policy');
    await user.tab();
    expect(screen.getByRole('button', { name: 'Create' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(readinessApi.saveEvaluationProfile).toHaveBeenCalled();
  });

  it('keeps the primary workflow available at a mobile viewport', async () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 390,
    });
    window.dispatchEvent(new Event('resize'));
    renderPage();
    await screen.findByRole('heading', { name: 'Evaluation readiness' });
    expect(screen.getByLabelText('New profile name')).toBeInTheDocument();
    expect(
      screen.getByRole('table', { name: 'Rule compliance history' })
    ).toBeInTheDocument();
  });

  it('announces loading and error states', async () => {
    let resolve;
    readinessApi.fetchEvaluationReadiness.mockReturnValue(
      new Promise((r) => {
        resolve = r;
      })
    );
    renderPage();
    expect(
      screen.getByRole('status', { name: 'Building evaluation readiness…' })
    ).toBeInTheDocument();
    resolve(payload);
    await screen.findByRole('heading', { name: 'Evaluation readiness' });

    readinessApi.fetchEvaluationReadiness.mockRejectedValueOnce(
      new Error('offline')
    );
    renderPage();
    expect(await screen.findByText('offline')).toBeInTheDocument();
  });

  it('keeps dialog focus behavior accessible for confirmation workflows', async () => {
    const onConfirm = vi.fn();
    renderPage();
    render(
      <ConfirmationDialog
        open
        title='Confirm profile change'
        description='This updates the active evaluation policy.'
        confirmLabel='Save profile'
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Confirm profile change',
    });
    expect(dialog).toHaveAttribute('aria-describedby');
    fireEvent.keyDown(dialog, { key: 'Tab' });
    expect(
      screen.getByRole('button', { name: 'Save profile' })
    ).toBeInTheDocument();
  });
});
