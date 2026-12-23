import { fireEvent, render, screen, waitFor } from '@/test/render';
import { beforeEach, expect, test, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { createTortoiseTheme } from '@/theme/theme';
import api from '@/services/api';
import {
  KnowledgeCards,
  KnowledgePicker,
  allApproved,
} from '@/pages/Knowledge/shared';
import ContextAnalytics from '@/pages/Knowledge/ContextAnalytics';
import PreparationEditor from '@/pages/Knowledge/PreparationEditor';
import KnowledgePage from '@/pages/Knowledge/KnowledgePage';

vi.mock('@/services/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

beforeEach(() => {
  vi.clearAllMocks();
  api.get.mockResolvedValue({ data: { items: [], total: 0 } });
});

for (const mode of ['dark', 'light'])
  test(`knowledge preserves probability qualifications and provenance in ${mode}`, () => {
    render(
      <MemoryRouter>
        <ThemeProvider theme={createTortoiseTheme(mode)}>
          <KnowledgeCards
            items={[
              {
                _id: 'one',
                name: 'Conditional observation',
                kind: 'probability',
                status: 'approved',
                interpretation: 'Source-qualified statement',
                probability: {
                  value: 60,
                  event: 'Example outcome',
                  conditions: 'Only when A',
                  qualifications: 'Except B',
                  timeframe: 'Five bars',
                },
                references: [
                  {
                    sourceId: 'source',
                    sectionId: 'page-2',
                    page: 2,
                    sourceType: 'PERSONAL_NOTES',
                    heading: 'Context',
                  },
                ],
              },
            ]}
          />
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('conditions: Only when A')).toBeVisible();
    expect(screen.getByText('qualifications: Except B')).toBeVisible();
    expect(screen.getByText('timeframe: Five bars')).toBeVisible();
    expect(
      screen.getByRole('link', { name: /PERSONAL_NOTES/ })
    ).toHaveAttribute('href', '/knowledge?source=source&section=page-2');
  });

test('approved catalog loads all pages and never requests unreviewed items', async () => {
  api.get
    .mockResolvedValueOnce({ data: { items: [{ _id: 'a' }], total: 2 } })
    .mockResolvedValueOnce({ data: { items: [{ _id: 'b' }], total: 2 } });

  expect((await allApproved()).map((i) => i._id)).toEqual(['a', 'b']);
  expect(api.get).toHaveBeenNthCalledWith(2, '/knowledge/items', {
    params: { status: 'approved', page: 2, limit: 25 },
  });
});

test('empty approved picker explains the review requirement', async () => {
  render(<KnowledgePicker value={[]} onChange={() => {}} />);
  expect(
    await screen.findByText(/Approve source-backed knowledge/)
  ).toBeVisible();
});

test('methodology keeps review inline and provides an explicit close action', async () => {
  const item = {
    _id: 'item-1',
    name: 'Opening range',
    kind: 'concept',
    status: 'needs_review',
    interpretation: 'A reviewed interpretation.',
    details: {},
    references: [],
  };

  api.get.mockImplementation((path) => {
    if (path === '/knowledge/metadata')
      return Promise.resolve({
        data: {
          kinds: ['concept'],
          statuses: ['needs_review'],
          relationshipTypes: ['related_to'],
          sourceTypes: ['PERSONAL_NOTES'],
        },
      });
    if (path === '/knowledge/sources')
      return Promise.resolve({
        data: [
          {
            _id: 'source-1',
            title: 'Trading notes',
            sections: [
              {
                id: 'section-1',
                page: 1,
                heading: 'Opening range',
                text: 'Source text',
              },
            ],
          },
        ],
      });
    if (path === '/knowledge/items')
      return Promise.resolve({ data: { items: [item], total: 1 } });
    if (path === '/knowledge/items/item-1')
      return Promise.resolve({ data: item });
    if (path === '/knowledge/relationships')
      return Promise.resolve({ data: [] });
    if (path === '/strategies' || path === '/playbooks')
      return Promise.resolve({ data: [] });
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  });

  render(
    <MemoryRouter initialEntries={['/knowledge?item=item-1']}>
      <KnowledgePage />
    </MemoryRouter>
  );

  const selected = await screen.findByRole('button', {
    name: /Opening range/,
  });
  expect(selected).toHaveAttribute('aria-expanded', 'true');
  expect(
    screen.getByRole('region', { name: 'Review knowledge' })
  ).toBeVisible();

  fireEvent.click(
    screen.getByRole('button', { name: 'Close knowledge review' })
  );

  await waitFor(() =>
    expect(selected).toHaveAttribute('aria-expanded', 'false')
  );
});

test('context analytics keeps existing filters, sample counts, currency and R coverage', async () => {
  api.post.mockResolvedValue({
    data: {
      sampleSize: 2,
      groups: [
        {
          currency: 'USD',
          sampleSize: 2,
          winningTrades: 1,
          losingTrades: 1,
          openTrades: 0,
          netPnL: 10,
          winRate: 50,
          profitFactor: 2,
          totalR: 1,
          avgR: 0.5,
          rSampleSize: 2,
          expectancy: 5,
          maxDrawdown: -10,
          interpretation: 'Observed personal sample',
        },
      ],
    },
  });

  render(
    <ContextAnalytics
      initialIds={['a', 'b']}
      filters={{ accountId: 'account', dateFrom: '2026-01-01T00:00:00Z' }}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: 'Compare my trades' }));

  expect(await screen.findByText('Closed-trade sample: 2')).toBeVisible();
  expect(screen.getByText('USD · 2 closed trades')).toBeVisible();
  expect(screen.getByText(/R sample 2/)).toBeVisible();
  expect(api.post).toHaveBeenCalledWith(
    '/knowledge/analytics',
    expect.objectContaining({
      knowledgeIds: ['a', 'b'],
      accountId: 'account',
      dateFrom: '2026-01-01T00:00:00Z',
    })
  );
});

test('analytics error is explicit and old results clear when account filters change', async () => {
  api.post.mockRejectedValue(new Error('Unavailable'));
  const { rerender } = render(
    <ContextAnalytics filters={{ accountId: 'a' }} />
  );

  fireEvent.click(screen.getByRole('button', { name: 'Compare my trades' }));

  expect(await screen.findByText('Unavailable')).toBeVisible();
  rerender(<ContextAnalytics filters={{ accountId: 'b' }} />);
  await waitFor(() =>
    expect(screen.queryByText(/Closed-trade sample/)).not.toBeInTheDocument()
  );
});

test('pre-market scenario editor preserves freeform context and adds explicit scenario fields', () => {
  const change = vi.fn();
  render(
    <PreparationEditor
      value={{
        priorDay: 'Existing preparation',
        knowledgeIds: [],
        levels: [],
        scenarios: [],
      }}
      onChange={change}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: 'Add scenario' }));

  expect(change).toHaveBeenCalledWith(
    expect.objectContaining({
      priorDay: 'Existing preparation',
      scenarios: [
        expect.objectContaining({
          condition: '',
          context: '',
          lookFor: '',
          avoid: '',
          invalidatedBy: '',
        }),
      ],
    })
  );
});
