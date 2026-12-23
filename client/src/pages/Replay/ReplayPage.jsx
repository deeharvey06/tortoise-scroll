import { useSearchParams } from 'react-router-dom';
import { Alert, Box, Tabs, Tab } from '@mui/material';
import TradeReviewPage from '@/pages/Replay/TradeReviewPage';
import ReplayWorkspace from '@/pages/Replay/ReplayWorkspace';
import PageHeader from '@/components/PageHeader';
import MissedTradeQueue from '@/pages/Replay/MissedTradeQueue';

export default function ReplayPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const tab = requestedTab === 'trades' ? 'trades' : 'market';
  const missedTraining = searchParams.get('training') === 'missed';
  const trainingTradeId = searchParams.get('tradeId');

  const handleTabChange = (_event, value) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value === 'market') nextParams.delete('tab');
    else nextParams.set('tab', value);
    setSearchParams(nextParams);
  };

  return (
    <Box>
      <PageHeader
        eyebrow='Review & training'
        title='Replay'
        description='Practice reading historical markets or review completed trades in one focused workspace.'
      />
      <Tabs
        value={tab}
        onChange={handleTabChange}
        aria-label='Replay workspace'
        sx={{ mb: 3 }}
      >
        <Tab value='market' label='Market replay' />
        <Tab value='trades' label='Trade review' />
      </Tabs>
      {tab === 'market' ? (
        <>
          <MissedTradeQueue />
          {missedTraining && (
            <Alert severity='info' sx={{ mb: 3 }}>
              Missed-trade drill{trainingTradeId ? ` · ${trainingTradeId}` : ''}
              : use blind replay to identify context, predict the next move,
              commit to Long, Short, or Wait, then review the outcome only after
              the decision.
            </Alert>
          )}
          <ReplayWorkspace trainingTradeId={trainingTradeId} />
        </>
      ) : (
        <TradeReviewPage />
      )}
    </Box>
  );
}
