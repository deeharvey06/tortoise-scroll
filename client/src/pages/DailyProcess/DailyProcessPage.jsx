import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import SaveIcon from '@mui/icons-material/SaveOutlined';

import PageHeader from '@/components/PageHeader';
import RefreshStatus from '@/components/ui/RefreshStatus';
import { ErrorState, LoadingState, MetricCard, Panel, SectionHeader } from '@/components/ui';
import * as dailyProcessApi from '@/services/dailyProcessService';
import * as riskApi from '@/services/riskService';
import { useFilterStore } from '@/store/useFilterStore';

const emptyRecord = (date) => ({
  date,
  premarket: { fitToTrade: false, fitToTradeReason: '', timeframeReview: false, patternsReviewed: false, newsReviewed: false, marketContext: '', alwaysIn: '', pullbackDepth: '', keyLevels: '', bias: '', invalidation: '' },
  rulesOfEngagement: { allowedSetups: '', entryTrigger: '', stopAndManagement: '', noTradeConditions: '' },
  riskControls: { riskConfirmed: false, dailyLimitConfirmed: false, tradeCountConfirmed: false, sessionEndConfirmed: false, readyToTrade: false },
  postmarket: { marketRead: '', whatWentRight: '', whatWentWrong: '', oneImprovement: '' },
  completion: { premarket: false, rulesOfEngagement: false, riskControls: false, postmarket: false, complete: false },
});

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function mergeRecord(record, date) {
  const base = emptyRecord(date);
  return {
    date,
    premarket: { ...base.premarket, ...(record?.premarket || {}) },
    rulesOfEngagement: { ...base.rulesOfEngagement, ...(record?.rulesOfEngagement || {}) },
    riskControls: { ...base.riskControls, ...(record?.riskControls || {}) },
    postmarket: { ...base.postmarket, ...(record?.postmarket || {}) },
    completion: { ...base.completion, ...(record?.completion || {}) },
  };
}

export default function DailyProcessPage() {
  const accountId = useFilterStore((state) => state.accountId);
  const [date, setDate] = useState(localDate);
  const [record, setRecord] = useState(() => emptyRecord(localDate()));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState('');
  const [riskDashboard, setRiskDashboard] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    dailyProcessApi.fetchDailyProcess(date)
      .then((data) => active && setRecord(mergeRecord(data, date)))
      .catch((requestError) => active && setError(requestError.response?.data?.error?.message || requestError.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [date]);

  useEffect(() => {
    let active = true;
    riskApi
      .fetchRiskDashboard(accountId || undefined)
      .then((data) => active && setRiskDashboard(data))
      .catch(() => active && setRiskDashboard(null));
    return () => { active = false; };
  }, [accountId]);

  const premarketChecks = useMemo(() => ['fitToTrade', 'timeframeReview', 'patternsReviewed', 'newsReviewed'].filter((key) => record.premarket[key]).length, [record]);
  const riskChecks = useMemo(() => ['riskConfirmed', 'dailyLimitConfirmed', 'tradeCountConfirmed', 'sessionEndConfirmed', 'readyToTrade'].filter((key) => record.riskControls[key]).length, [record]);
  const completion = useMemo(() => {
    const premarket = ['fitToTrade', 'timeframeReview', 'patternsReviewed', 'newsReviewed'].every((key) => record.premarket[key]);
    const rulesOfEngagement = Object.values(record.rulesOfEngagement).every(Boolean);
    const riskControls = Object.values(record.riskControls).every(Boolean);
    const postmarket = Object.values(record.postmarket).every(Boolean);
    return { premarket, rulesOfEngagement, riskControls, postmarket, complete: premarket && rulesOfEngagement && riskControls && postmarket };
  }, [record]);

  const update = (section, field, value) => setRecord((current) => ({ ...current, [section]: { ...current[section], [field]: value } }));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const saved = await dailyProcessApi.saveDailyProcess({
        ...record,
        accountId: accountId || null,
      });
      setRecord(mergeRecord(saved, date));
      setToast('Daily process saved');
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || requestError.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label='Loading daily process…' skeletonRows={6} />;
  if (error && !record) return <ErrorState message={error} />;

  return (
    <Box>
      <RefreshStatus refreshing={saving} />
      <PageHeader eyebrow='Daily process' title='Premarket & daily review' description='Turn market preparation, risk readiness, and post-market learning into one repeatable daily record.' />
      {error && <ErrorState compact message={error} sx={{ mb: 2 }} />}
      {toast && <Typography role='status' color='success.main' sx={{ mb: 2 }}>{toast}</Typography>}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 3 }}>
        <TextField type='date' label='Process date' value={date} onChange={(event) => setDate(event.target.value)} InputLabelProps={{ shrink: true }} size='small' />
        <Button variant='contained' startIcon={<SaveIcon />} onClick={save} disabled={saving}>Save daily process</Button>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}><MetricCard label='Premarket checks' value={`${premarketChecks} / 4`} /></Grid>
        <Grid item xs={6} md={3}><MetricCard label='Risk controls' value={`${riskChecks} / 5`} /></Grid>
        <Grid item xs={6} md={3}><MetricCard label='Rules of engagement' value={completion.rulesOfEngagement ? 'Complete' : 'In progress'} /></Grid>
        <Grid item xs={6} md={3}><MetricCard label='Daily completion' value={completion.complete ? 'Complete' : 'In progress'} /></Grid>
      </Grid>

      <Panel sx={{ mb: 3 }}>
        <SectionHeader title='Premarket preparation' description='Complete these notes before the trading window so your plan is explicit before price moves.' />
        <FormGroup row sx={{ mt: 2, gap: { xs: 0, sm: 2 } }}>
          <FormControlLabel
            control={<Checkbox checked={record.premarket.fitToTrade} onChange={(event) => update('premarket', 'fitToTrade', event.target.checked)} />}
            label='Confirm you are fit to trade today'
          />
          <FormControlLabel control={<Checkbox checked={record.premarket.timeframeReview} onChange={(event) => update('premarket', 'timeframeReview', event.target.checked)} />} label='Timeframes reviewed' />
          <FormControlLabel control={<Checkbox checked={record.premarket.patternsReviewed} onChange={(event) => update('premarket', 'patternsReviewed', event.target.checked)} />} label='Patterns reviewed' />
          <FormControlLabel control={<Checkbox checked={record.premarket.newsReviewed} onChange={(event) => update('premarket', 'newsReviewed', event.target.checked)} />} label='News reviewed' />
        </FormGroup>
        <Typography variant='body2' color='warning.main' sx={{ mt: 1 }}>
          If you are sick, rushed, or distracted by work, sit out and journal instead.
        </Typography>
        {!record.premarket.fitToTrade && (
          <TextField
            fullWidth
            label='Fit-to-trade note'
            value={record.premarket.fitToTradeReason}
            onChange={(event) => update('premarket', 'fitToTradeReason', event.target.value)}
            placeholder='Reason for sitting out or what needs to change'
            sx={{ mt: 2 }}
          />
        )}
        <Grid container spacing={2} sx={{ mt: 0 }}>
          <Grid item xs={12} md={6}><TextField fullWidth multiline minRows={3} label='Market context' value={record.premarket.marketContext} onChange={(event) => update('premarket', 'marketContext', event.target.value)} /></Grid>
          <Grid item xs={12} md={6}><TextField fullWidth multiline minRows={3} label='Key levels' value={record.premarket.keyLevels} onChange={(event) => update('premarket', 'keyLevels', event.target.value)} /></Grid>
          <Grid item xs={12} md={4}><TextField fullWidth label='Always-in direction' value={record.premarket.alwaysIn} onChange={(event) => update('premarket', 'alwaysIn', event.target.value)} /></Grid>
          <Grid item xs={12} md={4}><TextField fullWidth label='Pullback depth / structure' value={record.premarket.pullbackDepth} onChange={(event) => update('premarket', 'pullbackDepth', event.target.value)} /></Grid>
          <Grid item xs={12} md={4}><TextField fullWidth select label='Bias' value={record.premarket.bias} onChange={(event) => update('premarket', 'bias', event.target.value)}><MenuItem value=''>Unclear / not set</MenuItem><MenuItem value='bullish'>Bullish</MenuItem><MenuItem value='bearish'>Bearish</MenuItem><MenuItem value='unclear'>Unclear</MenuItem></TextField></Grid>
          <Grid item xs={12}><TextField fullWidth label='Invalidation condition' value={record.premarket.invalidation} onChange={(event) => update('premarket', 'invalidation', event.target.value)} /></Grid>
        </Grid>
      </Panel>

      <Panel sx={{ mb: 3 }}>
        <SectionHeader title='Psychological preparation' description='Review declarative trading rules and IF/THEN responses before the session.' />
        <Grid container spacing={2} sx={{ mt: 0 }}>
          <Grid item xs={12} md={6}><TextField fullWidth multiline minRows={3} label='IF/THEN — valid setup, hesitation, or entry missed' value={record.rulesOfEngagement.allowedSetups} onChange={(event) => update('rulesOfEngagement', 'allowedSetups', event.target.value)} /></Grid>
          <Grid item xs={12} md={6}><TextField fullWidth multiline minRows={3} label='IF/THEN — entry trigger and execution' value={record.rulesOfEngagement.entryTrigger} onChange={(event) => update('rulesOfEngagement', 'entryTrigger', event.target.value)} /></Grid>
          <Grid item xs={12} md={6}><TextField fullWidth multiline minRows={3} label='Declarative rules — stop and management' value={record.rulesOfEngagement.stopAndManagement} onChange={(event) => update('rulesOfEngagement', 'stopAndManagement', event.target.value)} /></Grid>
          <Grid item xs={12} md={6}><TextField fullWidth multiline minRows={3} label='Declarative rules — no-trade conditions' value={record.rulesOfEngagement.noTradeConditions} onChange={(event) => update('rulesOfEngagement', 'noTradeConditions', event.target.value)} /></Grid>
        </Grid>
      </Panel>

      <Panel sx={{ mb: 3 }}>
        <SectionHeader title='Risk limit policy' description='The limits below come from the authoritative Risk configuration.' />
        {riskDashboard?.settings ? (
          <Grid container spacing={2} sx={{ mt: 0 }}>
            <Grid item xs={12} sm={6}><MetricCard label='Max daily loss' value={riskDashboard.settings.maxDailyLoss == null ? 'Not configured' : `$${Number(riskDashboard.settings.maxDailyLoss).toFixed(2)}`} /></Grid>
            <Grid item xs={12} sm={6}><MetricCard label='Max risk per trade' value={riskDashboard.settings.maxRiskPerTrade == null ? 'Not configured' : `$${Number(riskDashboard.settings.maxRiskPerTrade).toFixed(2)}`} /></Grid>
            <Grid item xs={12} sm={6}><MetricCard label='Max trades per day' value={riskDashboard.settings.maxTradesPerDay == null ? 'Not configured' : String(riskDashboard.settings.maxTradesPerDay)} /></Grid>
            <Grid item xs={12} sm={6}><MetricCard label='Max consecutive losses' value={riskDashboard.settings.maxConsecutiveLosses == null ? 'Not configured' : String(riskDashboard.settings.maxConsecutiveLosses)} /></Grid>
          </Grid>
        ) : (
          <Box sx={{ mt: 2 }}>
            <Typography variant='body2' color='text.secondary'>No risk policy is configured for this account or the global fallback.</Typography>
            <Button size='small' href='/risk' sx={{ mt: 1 }}>Configure risk limits</Button>
          </Box>
        )}
      </Panel>

      <Panel sx={{ mb: 3 }}>
        <SectionHeader title='Risk and readiness' description='Confirm the limits and commitments that must remain true before taking a trade.' />
        <FormGroup sx={{ mt: 2 }}>
          <FormControlLabel control={<Checkbox checked={record.riskControls.riskConfirmed} onChange={(event) => update('riskControls', 'riskConfirmed', event.target.checked)} />} label='Per-trade risk is known and acceptable' />
          <FormControlLabel control={<Checkbox checked={record.riskControls.dailyLimitConfirmed} onChange={(event) => update('riskControls', 'dailyLimitConfirmed', event.target.checked)} />} label='Daily loss limit is known' />
          <FormControlLabel control={<Checkbox checked={record.riskControls.tradeCountConfirmed} onChange={(event) => update('riskControls', 'tradeCountConfirmed', event.target.checked)} />} label='Maximum trade count is known' />
          <FormControlLabel control={<Checkbox checked={record.riskControls.sessionEndConfirmed} onChange={(event) => update('riskControls', 'sessionEndConfirmed', event.target.checked)} />} label='Session end and stop conditions are known' />
          <FormControlLabel control={<Checkbox checked={record.riskControls.readyToTrade} onChange={(event) => update('riskControls', 'readyToTrade', event.target.checked)} />} label='I am ready to trade this plan' />
        </FormGroup>
      </Panel>

      <Panel>
        <SectionHeader title='Post-market review' description='Capture observations while they are fresh. Keep the review specific enough to guide the next session.' />
        <Grid container spacing={2} sx={{ mt: 0 }}>
          <Grid item xs={12}><TextField fullWidth multiline minRows={3} label='Market read' value={record.postmarket.marketRead} onChange={(event) => update('postmarket', 'marketRead', event.target.value)} /></Grid>
          <Grid item xs={12} md={4}><TextField fullWidth multiline minRows={5} label='What went right' value={record.postmarket.whatWentRight} onChange={(event) => update('postmarket', 'whatWentRight', event.target.value)} /></Grid>
          <Grid item xs={12} md={4}><TextField fullWidth multiline minRows={5} label='What went wrong' value={record.postmarket.whatWentWrong} onChange={(event) => update('postmarket', 'whatWentWrong', event.target.value)} /></Grid>
          <Grid item xs={12} md={4}><TextField fullWidth multiline minRows={5} label='One improvement for next session' value={record.postmarket.oneImprovement} onChange={(event) => update('postmarket', 'oneImprovement', event.target.value)} /></Grid>
        </Grid>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}><Button variant='outlined' startIcon={<SaveIcon />} onClick={save} disabled={saving}>Save review</Button></Box>
      </Panel>
    </Box>
  );
}
