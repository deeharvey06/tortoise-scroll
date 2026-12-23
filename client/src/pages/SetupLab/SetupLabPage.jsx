import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ScienceIcon from '@mui/icons-material/ScienceOutlined';
import PageHeader from '@/components/PageHeader';
import { ErrorState, MetricCard, Panel, SectionHeader } from '@/components/ui';
import * as analyticsApi from '@/services/analyticsService';

const sessions = [
  '',
  'pre-market',
  'open',
  'mid-day',
  'power-hour',
  'after-hours',
];
const display = (value, suffix = '') =>
  value == null ? '—' : `${value}${suffix}`;

export default function SetupLabPage() {
  const [setup, setSetup] = useState('');
  const [session, setSession] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runTest = async () => {
    if (!setup.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await analyticsApi.fetchDashboard({
        setup: setup.trim(),
        session: session || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setResult(data);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message || requestError.message
      );
    } finally {
      setLoading(false);
    }
  };

  const summary = result?.summary;
  const sampleSize = summary?.closedTrades || 0;
  const sampleReady = sampleSize >= 30;
  const sessionRows = result?.bySession || [];

  return (
    <Box>
      <PageHeader
        eyebrow='Testing lab'
        title='Setup Testing Lab'
        description='Evaluate one setup against your recorded trades, keep context explicit, and respect the evidence available in the sample.'
        actions={<ScienceIcon color='primary' />}
      />
      <Panel sx={{ mb: 3 }}>
        <SectionHeader
          title='Define a test'
          description='This lab analyzes your actual closed trades. It does not invent hypothetical fills or imply statistical certainty from a small sample.'
        />
        <Grid container spacing={2} alignItems='center'>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              label='Setup label'
              value={setup}
              onChange={(event) => setSetup(event.target.value)}
              placeholder='e.g. H2 pullback'
            />
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <TextField
              fullWidth
              select
              label='Session'
              value={session}
              onChange={(event) => setSession(event.target.value)}
            >
              <MenuItem value=''>All sessions</MenuItem>
              {sessions.slice(1).map((value) => (
                <MenuItem key={value} value={value}>
                  {value}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={6} md={2}>
            <TextField
              fullWidth
              type='date'
              label='From'
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={6} md={2}>
            <TextField
              fullWidth
              type='date'
              label='To'
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} md={2}>
            <Button
              fullWidth
              variant='contained'
              onClick={runTest}
              disabled={loading || !setup.trim()}
            >
              {loading ? 'Testing…' : 'Run setup test'}
            </Button>
          </Grid>
        </Grid>
      </Panel>
      {error && <ErrorState compact message={error} sx={{ mb: 3 }} />}
      {!result && !error && (
        <Panel>
          <Typography color='text.secondary'>
            Enter a setup label to begin a test.
          </Typography>
        </Panel>
      )}
      {result && (
        <>
          <Panel sx={{ mb: 3 }}>
            <SectionHeader
              eyebrow={sampleReady ? 'Evidence threshold met' : 'Small sample'}
              title={`${setup} test results`}
              description={
                sampleReady
                  ? 'The current sample is large enough for structured review. Continue collecting evidence before changing the playbook.'
                  : `Only ${sampleSize} closed trade${sampleSize === 1 ? '' : 's'} match this test. Treat the result as exploratory until the sample grows.`
              }
            />
            <Grid container spacing={2}>
              <Grid item xs={6} md={2}>
                <MetricCard label='Sample' value={sampleSize} />
              </Grid>
              <Grid item xs={6} md={2}>
                <MetricCard
                  label='Win rate'
                  value={display(summary?.winRate, '%')}
                />
              </Grid>
              <Grid item xs={6} md={2}>
                <MetricCard
                  label='Expectancy'
                  value={display(summary?.expectancy, '')}
                />
              </Grid>
              <Grid item xs={6} md={2}>
                <MetricCard label='Avg R' value={display(summary?.avgR, 'R')} />
              </Grid>
              <Grid item xs={6} md={2}>
                <MetricCard
                  label='Profit factor'
                  value={display(summary?.profitFactor)}
                />
              </Grid>
              <Grid item xs={6} md={2}>
                <MetricCard label='Net P&L' value={display(summary?.netPnL)} />
              </Grid>
            </Grid>
          </Panel>
          <Panel>
            <SectionHeader
              title='Context breakdown'
              description='Use this comparison to identify where the setup belongs—and where it should be left alone.'
            />
            {!sessionRows.length ? (
              <Typography color='text.secondary'>
                No session breakdown is available for this sample.
              </Typography>
            ) : (
              <Table size='small' aria-label='Setup performance by session'>
                <TableHead>
                  <TableRow>
                    <TableCell>Session</TableCell>
                    <TableCell align='right'>Trades</TableCell>
                    <TableCell align='right'>Win rate</TableCell>
                    <TableCell align='right'>Avg R</TableCell>
                    <TableCell align='right'>Net P&L</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {sessionRows.map((row) => (
                    <TableRow key={row.key || row.label}>
                      <TableCell>
                        {row.label || row.key || 'Unspecified'}
                      </TableCell>
                      <TableCell align='right'>
                        {row.count ?? row.totalTrades ?? '—'}
                      </TableCell>
                      <TableCell align='right'>
                        {display(row.winRate, '%')}
                      </TableCell>
                      <TableCell align='right'>
                        {display(row.avgR, 'R')}
                      </TableCell>
                      <TableCell align='right'>{display(row.netPnL)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Panel>
        </>
      )}
    </Box>
  );
}
