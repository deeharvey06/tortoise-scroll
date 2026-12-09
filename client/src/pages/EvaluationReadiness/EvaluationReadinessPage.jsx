import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';

import PageHeader from '@/components/PageHeader';
import KpiCard from '@/components/KpiCard';
import { ErrorState, LoadingState, Panel, SectionHeader, StatusBadge } from '@/components/ui';
import { useFilterParams, useFilterStore } from '@/store/useFilterStore';
import { fetchRiskDashboard } from '@/services/riskService';
import { fetchReport } from '@/services/reportsService';

const CHECKLIST = [
  ['policy', 'Risk policy is configured for this account'],
  ['wrapper', 'Account-wrapper rules are understood'],
  ['drawdown', 'Drawdown is within the evaluation limit'],
  ['consistency', 'Consistency metrics have a sufficient sample'],
  ['compliance', 'Recent trades show rule compliance'],
];

function readChecklist(accountId) {
  try {
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    return storage ? JSON.parse(storage.getItem(`evaluation-readiness:${accountId || 'global'}`) || '{}') : {};
  } catch {
    return {};
  }
}

export default function EvaluationReadinessPage() {
  const params = useFilterParams();
  const paramsKey = JSON.stringify(params);
  const { accountId } = useFilterStore();
  const [data, setData] = useState(null);
  const [checklist, setChecklist] = useState(() => readChecklist(accountId));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setChecklist(readChecklist(accountId));
  }, [accountId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([
      fetchRiskDashboard(accountId || undefined),
      fetchReport('performance', params),
      fetchReport('behavior', params),
    ])
      .then(([risk, performance, behavior]) => active && setData({ risk, performance, behavior }))
      .catch((err) => active && setError(err.response?.data?.error?.message || err.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [accountId, paramsKey]);

  const completion = useMemo(() => CHECKLIST.filter(([key]) => checklist[key]).length, [checklist]);
  const summary = data?.performance?.summary || {};
  const current = data?.risk?.current || {};
  const settings = data?.risk?.settings || {};
  const violations = data?.behavior?.ruleViolations || {};
  const sampleSize = summary.closedTrades ?? data?.behavior?.sampleSize ?? 0;
  const consistencyReady = sampleSize >= 30;
  const complianceReady = violations.violationRate == null || violations.violationRate <= 10;
  const policyConfigured = Object.values(settings).some((value) => value !== null && value !== undefined);
  const readiness = completion === CHECKLIST.length && consistencyReady && complianceReady ? 'Ready for review' : 'Needs attention';

  const toggle = (key) => {
    const next = { ...checklist, [key]: !checklist[key] };
    setChecklist(next);
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    storage?.setItem(`evaluation-readiness:${accountId || 'global'}`, JSON.stringify(next));
  };

  if (loading) return <LoadingState label='Building evaluation readiness…' skeletonRows={6} />;
  if (error) return <ErrorState message={error} />;

  return (
    <Box>
      <PageHeader
        eyebrow='Evaluation preparation'
        title='Evaluation readiness'
        description='Bring risk policy, account rules, consistency, and compliance into one reviewable decision.'
        actions={<StatusBadge label={readiness} tone={readiness === 'Ready for review' ? 'positive' : 'warning'} />}
      />

      <Grid container spacing={1.5} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}><KpiCard label='Checklist' value={`${completion} / ${CHECKLIST.length}`} /></Grid>
        <Grid item xs={6} sm={3}><KpiCard label='Sample size' value={sampleSize} /></Grid>
        <Grid item xs={6} sm={3}><KpiCard label='Max drawdown' value={summary.maxDrawdown ?? current.maxDrawdown ?? null} suffix='$' /></Grid>
        <Grid item xs={6} sm={3}><KpiCard label='Rule violations' value={violations.violations ?? 0} /></Grid>
      </Grid>

      {!consistencyReady && <Alert severity='warning' sx={{ mb: 2 }}>Consistency is provisional: collect at least 30 closed trades before relying on this evaluation decision.</Alert>}

      <Grid container spacing={2}>
        <Grid item xs={12} md={7}>
          <Panel>
            <SectionHeader eyebrow='Readiness gate' title='Pre-evaluation checklist' description='These confirmations are saved per account so preparation is explicit and repeatable.' />
            {CHECKLIST.map(([key, label]) => (
              <FormControlLabel key={key} sx={{ display: 'flex', mb: 1 }} control={<Checkbox checked={!!checklist[key]} onChange={() => toggle(key)} />} label={label} />
            ))}
          </Panel>
        </Grid>
        <Grid item xs={12} md={5}>
          <Panel sx={{ height: '100%' }}>
            <SectionHeader eyebrow='Policy snapshot' title='Account-wrapper rules' description='The active risk settings are the wrapper around every trade.' />
            <Typography variant='body2' sx={{ mb: 1 }}>Daily loss limit: <strong>{settings.maxDailyLoss ?? 'Not configured'}</strong></Typography>
            <Typography variant='body2' sx={{ mb: 1 }}>Weekly loss limit: <strong>{settings.maxWeeklyLoss ?? 'Not configured'}</strong></Typography>
            <Typography variant='body2' sx={{ mb: 1 }}>Max trades per day: <strong>{settings.maxTradesPerDay ?? 'Not configured'}</strong></Typography>
            <Typography variant='body2' sx={{ mb: 1 }}>Max risk per trade: <strong>{settings.maxRiskPerTrade ?? 'Not configured'}</strong></Typography>
            {!policyConfigured && <Alert severity='warning' sx={{ mt: 2 }}>Configure the account policy on the Risk page before evaluation.</Alert>}
          </Panel>
        </Grid>
        <Grid item xs={12}>
          <Panel>
            <SectionHeader eyebrow='Evidence' title='Consistency and compliance' description='Use the current filtered report range as the evidence window.' />
            <Grid container spacing={1.5}>
              <Grid item xs={6} sm={3}><KpiCard label='Win rate' value={summary.winRate ?? null} suffix='%' /></Grid>
              <Grid item xs={6} sm={3}><KpiCard label='Expectancy' value={summary.expectancy ?? null} suffix='R' /></Grid>
              <Grid item xs={6} sm={3}><KpiCard label='Violation rate' value={violations.violationRate ?? null} suffix='%' /></Grid>
              <Grid item xs={6} sm={3}><KpiCard label='Consecutive losses' value={current.consecutiveLosses ?? 0} /></Grid>
            </Grid>
            <Alert severity={complianceReady ? 'success' : 'warning'} sx={{ mt: 2 }}>
              {complianceReady ? 'Rule compliance is within the current readiness threshold.' : 'Rule violations exceed the current readiness threshold; review the affected trades.'}
            </Alert>
          </Panel>
        </Grid>
      </Grid>
    </Box>
  );
}
