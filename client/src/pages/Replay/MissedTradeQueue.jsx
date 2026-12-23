import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import PlayArrowIcon from '@mui/icons-material/PlayArrowOutlined';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';
import { format } from 'date-fns';
import { routes, tradePath } from '@/config/routes';
import { EmptyState, ErrorState, Panel, SectionHeader } from '@/components/ui';
import * as tradeApi from '@/services/tradeService';

export default function MissedTradeQueue() {
  const [trades, setTrades] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    tradeApi
      .fetchTrades({
        missedOpportunity: true,
        limit: 8,
        page: 1,
        sortBy: 'entryTime',
        sortDir: 'desc',
      })
      .then((result) => active && setTrades(result.items || []))
      .catch(
        (requestError) =>
          active &&
          setError(
            requestError.response?.data?.error?.message || requestError.message
          )
      );
    return () => {
      active = false;
    };
  }, []);

  return (
    <Panel sx={{ mb: 3 }}>
      <SectionHeader
        eyebrow='Deliberate practice'
        title='Missed-trade practice queue'
        description='Review what you missed, then use blind replay to practice the decision before seeing the outcome.'
      />
      {error && <ErrorState compact message={error} />}
      {!error && !trades.length && (
        <EmptyState
          compact
          title='No missed trades queued'
          description='Mark a trade as missed to make it available for deliberate replay practice.'
        />
      )}
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        {trades.map((trade) => (
          <Box
            key={trade._id}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2,
              flexWrap: 'wrap',
              p: 1.5,
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant='subtitle2'>
                {trade.symbol} · {trade.setup || 'Unclassified setup'}
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                {format(new Date(trade.entryTime), 'PPP p')} ·{' '}
                {trade.session || 'Session not set'}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                component={RouterLink}
                to={tradePath(trade._id)}
                size='small'
                variant='outlined'
                startIcon={<VisibilityIcon />}
              >
                Review evidence
              </Button>
              <Button
                component={RouterLink}
                to={`${routes.replay}?training=missed&tradeId=${encodeURIComponent(trade._id)}`}
                size='small'
                variant='contained'
                startIcon={<PlayArrowIcon />}
              >
                Practice in replay
              </Button>
            </Box>
          </Box>
        ))}
      </Box>
    </Panel>
  );
}
