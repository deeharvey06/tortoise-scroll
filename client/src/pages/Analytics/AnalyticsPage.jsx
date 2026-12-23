import { RootOnly } from '@/components/auth/RouteGuards';
import RefreshStatus from '@/components/ui/RefreshStatus';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import { MetricCard } from '@/components/ui';

import { useFilterParams } from '@/store/useFilterStore';
import { ErrorState, LoadingState } from '@/components/ui';

import ContextAnalytics from '@/pages/Knowledge/ContextAnalytics';

import PageHeader from '@/components/PageHeader';

import BreakdownTable from '@/pages/Analytics/components/BreakdownTable';
import useAnalytics from '@/hooks/useAnalytics';

export default function AnalyticsPage() {
  const params = useFilterParams();
  const { data, loading, refreshing, error } = useAnalytics(params);

  return (
    <Box>
      <RefreshStatus refreshing={loading || refreshing} />
      <PageHeader
        eyebrow='Pattern analysis'
        title='Analytics'
        description='Every comparison is built from your closed trades. Sample size stays visible so weak signals are never presented as strong evidence.'
      />
      {loading ? (
        <LoadingState label='Loading analytics…' />
      ) : error ? (
        <ErrorState message={error} />
      ) : data ? (
        <>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} md={3}>
              <MetricCard
                label='Closed trades'
                value={data.summary?.closedTrades ?? 0}
                supportingText='In the selected range'
              />
            </Grid>
            <Grid item xs={6} md={3}>
              <MetricCard
                label='Net P&L'
                value={
                  data.summary?.netPnL == null
                    ? null
                    : `$${Number(data.summary.netPnL).toFixed(2)}`
                }
                colorByValue
              />
            </Grid>
            <Grid item xs={6} md={3}>
              <MetricCard
                label='Win rate'
                value={
                  data.summary?.winRate == null
                    ? null
                    : `${data.summary.winRate}%`
                }
              />
            </Grid>
            <Grid item xs={6} md={3}>
              <MetricCard
                label='Average R'
                value={
                  data.summary?.avgR == null
                    ? null
                    : `${Number(data.summary.avgR).toFixed(2)}R`
                }
                colorByValue
              />
            </Grid>
          </Grid>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <BreakdownTable title='P&L by symbol' rows={data.bySymbol} />
            </Grid>
            <Grid item xs={12} md={6}>
              <BreakdownTable title='P&L by setup' rows={data.bySetup} />
            </Grid>
            <Grid item xs={12} md={6}>
              <BreakdownTable title='P&L by strategy' rows={data.byStrategy} />
            </Grid>
            <Grid item xs={12} md={6}>
              <BreakdownTable title='P&L by session' rows={data.bySession} />
            </Grid>
            <Grid item xs={12} md={6}>
              <BreakdownTable
                title='P&L by direction'
                rows={data.byDirection}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <BreakdownTable
                title='P&L by day of week'
                rows={data.byDayOfWeek}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <BreakdownTable
                title='P&L by hour (entry, UTC)'
                rows={data.byHour}
              />
            </Grid>
          </Grid>
          <RootOnly>
            <ContextAnalytics filters={params} />
          </RootOnly>
        </>
      ) : null}
    </Box>
  );
}
