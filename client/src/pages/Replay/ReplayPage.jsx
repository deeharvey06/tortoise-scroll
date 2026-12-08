import { useSearchParams } from 'react-router-dom';
import { Box, Tabs, Tab } from '@mui/material';
import TradeReviewPage from '@/pages/Replay/TradeReviewPage';
import ReplayWorkspace from '@/pages/Replay/ReplayWorkspace';

export default function ReplayPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const tab = requestedTab === 'trades' ? 'trades' : 'market';

  const handleTabChange = (_event, value) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value === 'market') nextParams.delete('tab');
    else nextParams.set('tab', value);
    setSearchParams(nextParams);
  };

  return (
    <Box>
      <Tabs
        value={tab}
        onChange={handleTabChange}
        aria-label='Replay workspace'
        sx={{ mb: 3 }}
      >
        <Tab value='market' label='Market replay' />
        <Tab value='trades' label='Trade review' />
      </Tabs>
      {tab === 'market' ? <ReplayWorkspace /> : <TradeReviewPage />}
    </Box>
  );
}
