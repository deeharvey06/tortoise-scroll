import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import TradeDetailPage from '@/pages/Trades/TradeDetailPage';
import * as tradeApi from '@/services/tradeService';
import * as tagApi from '@/services/tagService';

vi.mock('@/services/tradeService', () => ({
  fetchTrade: vi.fn(),
  uploadScreenshot: vi.fn(),
  updateScreenshotCaption: vi.fn(),
  deleteScreenshot: vi.fn(),
  updateTrade: vi.fn(),
}));

vi.mock('@/services/tagService', () => ({ fetchTags: vi.fn() }));
vi.mock('@/pages/Knowledge/TradeMethodology', () => ({ default: () => null }));
vi.mock('@/components/auth/RouteGuards', () => ({
  RootOnly: ({ children }) => children,
}));

const trade = {
  _id: 'trade-1',
  symbol: 'ES',
  entryTime: '2026-12-09T08:00:00.000Z',
  exitTime: '2026-12-09T09:00:00.000Z',
  direction: 'long',
  quantity: 1,
  entryPrice: 100,
  exitPrice: 101,
  stopLoss: 99,
  netPnL: 100,
  grossPnL: 100,
  fees: 0,
  commission: 0,
  rMultiple: 1,
  holdingTimeSeconds: 3600,
  screenshots: [],
  screenshotRequirements: {
    required: ['before-entry', 'after-exit'],
    uploaded: [],
    missing: ['before-entry', 'after-exit'],
    complete: false,
  },
  labels: {
    account: 'Test account',
    strategy: 'Test strategy',
    playbook: null,
  },
  executionChecklist: {},
  hesitation: {},
};

function renderPage() {
  return render(
    <ThemeProvider theme={createTheme()}>
      <MemoryRouter initialEntries={['/trades/trade-1']}>
        <Routes>
          <Route path='/trades/:id' element={<TradeDetailPage />} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>
  );
}

describe('TradeDetailPage layout', () => {
  it('keeps the execution, context, journal, and process panels in one flow container', async () => {
    tradeApi.fetchTrade.mockResolvedValue(trade);
    tagApi.fetchTags.mockResolvedValue([]);
    renderPage();

    const flow = await screen.findByTestId('trade-detail-content-flow');
    expect(flow.querySelectorAll('.trade-detail-column')).toHaveLength(4);
    expect(flow.children).toHaveLength(2);
    expect(
      flow.children[0].querySelectorAll('.trade-detail-column')
    ).toHaveLength(2);
    expect(
      flow.children[1].querySelectorAll('.trade-detail-column')
    ).toHaveLength(2);
    expect(
      [...flow.querySelectorAll('[data-section]')].map(
        (section) => section.dataset.section
      )
    ).toEqual(['execution', 'journal', 'context', 'process']);
    expect(
      [...flow.querySelectorAll('[data-section]')].map(
        (section) => getComputedStyle(section).order
      )
    ).toEqual(['1', '3', '2', '4']);
    expect(flow).toHaveTextContent('Order and fill record');
    expect(flow).toHaveTextContent('Trade classification');
    expect(flow).toHaveTextContent('Decision record');
    expect(flow).toHaveTextContent('Discipline and self-assessment');
  });
});
