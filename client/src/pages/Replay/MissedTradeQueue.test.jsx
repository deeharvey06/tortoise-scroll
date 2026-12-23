import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@/test/render';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import MissedTradeQueue from '@/pages/Replay/MissedTradeQueue';
import * as tradeApi from '@/services/tradeService';

vi.mock('@/services/tradeService', () => ({ fetchTrades: vi.fn() }));

describe('MissedTradeQueue', () => {
  it('loads missed trades and links each one to evidence review and blind replay', async () => {
    tradeApi.fetchTrades.mockResolvedValue({
      items: [
        {
          _id: 'trade-1',
          symbol: 'ES',
          setup: 'Double Top',
          entryTime: '2026-12-09T08:00:00.000Z',
          session: 'open',
        },
      ],
    });
    render(
      <MemoryRouter>
        <ThemeProvider theme={createTheme()}>
          <MissedTradeQueue />
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('ES · Double Top')).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Review evidence' })
    ).toHaveAttribute('href', '/trades/trade-1');
    expect(
      screen.getByRole('link', { name: 'Practice in replay' })
    ).toHaveAttribute('href', '/replay?training=missed&tradeId=trade-1');
    expect(tradeApi.fetchTrades).toHaveBeenCalledWith(
      expect.objectContaining({ missedOpportunity: true })
    );
  });
});
