import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CheckIcon from '@mui/icons-material/CheckCircleOutline';
import LockIcon from '@mui/icons-material/LockOutlined';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';

import PageHeader from '@/components/PageHeader';
import RefreshStatus from '@/components/ui/RefreshStatus';
import {
  ErrorState,
  LoadingState,
  MetricCard,
  Panel,
  SectionHeader,
  StatusBadge,
} from '@/components/ui';
import * as developmentPlanApi from '@/services/developmentPlanService';

const PHASES = [
  ['Operating process', 'Build a repeatable premarket, trading, and post-session routine.', ['Document 10 consecutive sessions', 'Complete an end-of-day journal entry'], '10 consecutive sessions with documented preparation and review'],
  ['Market context', 'Classify trend, range, breakout, reversal, and transition conditions.', ['Label 50 saved chart examples', 'State context in one sentence within 30 seconds'], '50 labeled examples with appropriate and inappropriate trade types explained'],
  ['Primary setup', 'Specialize in with-trend H2/L2 pullbacks before expanding setup types.', ['Collect 30 good, poor, and missed examples', 'Log simulated trades with the checklist'], '30+ simulated trades with at least 90% checklist adherence'],
  ['Execution and management', 'Execute valid setups promptly and manage them according to the written plan.', ['Complete 20 timed Replay exercises', 'Practice structural stops and planned exits'], '90% management adherence, zero mental stops, and zero stop widening'],
  ['Ranges and failed breakouts', 'Recognize trapped traders, failed breakouts, and range transitions.', ['Annotate 30 failed breakouts or range traps', 'Record context, entry, and outcome'], '30 annotated examples before live use'],
  ['The open', 'Study opening reversals, breakouts, and the transition into established structure.', ['Compare results before and after 7:30 AM PT', 'Compare observe-first and trade-from-open practice'], 'Documented comparisons across opening conditions'],
  ['Evaluation readiness', 'Demonstrate stable execution, risk compliance, and reliable journaling.', ['Review at least 30 documented trades', 'Verify current account rules and drawdown limits'], 'Positive expectancy interpreted cautiously with no recurring risk violations'],
  ['Professional development', 'Expand complexity only when the core process is independently repeatable.', ['Review advanced context and management patterns', 'Run quarterly strategy reviews'], 'Standard of independence demonstrated across environments'],
].map(([title, objective, assignments, gate], index) => ({
  number: index + 1,
  title,
  objective,
  assignments,
  gate,
}));

function normalizePlan(plan) {
  const saved = new Map((plan?.phases || []).map((phase) => [phase.phaseNumber, phase]));
  return {
    currentPhase: plan?.currentPhase || 1,
    phases: PHASES.map((phase) => ({
      phaseNumber: phase.number,
      status: saved.get(phase.number)?.status || (phase.number === 1 ? 'current' : 'locked'),
      notes: saved.get(phase.number)?.notes || '',
    })),
  };
}

export default function DevelopmentPlanPage() {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    let active = true;
    developmentPlanApi.fetchDevelopmentPlan()
      .then((data) => active && setPlan(normalizePlan(data)))
      .catch((requestError) => active && setError(requestError.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const currentPhase = useMemo(
    () => PHASES.find((phase) => phase.number === plan?.currentPhase) || PHASES[0],
    [plan?.currentPhase]
  );

  const updatePhase = (phaseNumber, changes) => {
    setPlan((current) => ({
      ...current,
      phases: current.phases.map((phase) => phase.phaseNumber === phaseNumber ? { ...phase, ...changes } : phase),
    }));
  };

  const save = async (nextPlan = plan, message = 'Development plan saved') => {
    setSaving(true);
    setError(null);
    try {
      const saved = await developmentPlanApi.saveDevelopmentPlan(nextPlan);
      setPlan(normalizePlan(saved));
      setToast(message);
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const advance = () => {
    const nextPhaseNumber = Math.min(8, plan.currentPhase + 1);
    const nextPlan = {
      ...plan,
      currentPhase: nextPhaseNumber,
      phases: plan.phases.map((phase) =>
        phase.phaseNumber === plan.currentPhase
          ? { ...phase, status: 'complete' }
          : phase.phaseNumber === nextPhaseNumber
            ? { ...phase, status: 'current' }
            : phase
      ),
    };
    setPlan(nextPlan);
    save(nextPlan, nextPhaseNumber === 8 ? 'Final phase activated' : 'Phase advanced');
  };

  if (loading) return <LoadingState label='Loading development plan…' skeletonRows={5} />;
  if (error && !plan) return <ErrorState message={error} />;

  const currentNotes = plan.phases.find((phase) => phase.phaseNumber === plan.currentPhase)?.notes || '';
  return (
    <Box>
      <RefreshStatus refreshing={saving} />
      <PageHeader eyebrow='Process development' title='Development Plan' description='Turn preparation, execution, review, and risk evidence into a deliberate progression toward independent trading.' />
      {error && <ErrorState compact message={error} sx={{ mb: 3 }} />}
      {toast && <Typography role='status' color='success.main' sx={{ mb: 2 }}>{toast}</Typography>}

      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid item xs={6} md={3}><MetricCard label='Current phase' value={`${currentPhase.number} / 8`} /></Grid>
        <Grid item xs={6} md={3}><MetricCard label='Completed phases' value={plan.phases.filter((phase) => phase.status === 'complete').length} /></Grid>
        <Grid item xs={12} md={6}><Panel sx={{ height: '100%' }}><Typography variant='caption' color='text.secondary'>Advancement principle</Typography><Typography variant='body2' sx={{ mt: 1 }}>Advance when the evidence meets the gate—not simply when enough time has passed.</Typography></Panel></Grid>
      </Grid>

      <Panel sx={{ mb: 4 }}>
        <SectionHeader
          eyebrow={`Phase ${currentPhase.number}`}
          title={currentPhase.title}
          description={currentPhase.objective}
          actions={plan.currentPhase < 8 ? <Button variant='contained' startIcon={<CheckIcon />} onClick={advance} disabled={saving}>Complete and advance</Button> : null}
        />
        <Typography variant='subtitle2' sx={{ mt: 3, mb: 1 }}>Exit gate</Typography>
        <Typography variant='body2' color='text.secondary'>{currentPhase.gate}</Typography>
        <TextField fullWidth multiline minRows={4} label='Progress notes and evidence' value={currentNotes} onChange={(event) => updatePhase(plan.currentPhase, { notes: event.target.value })} sx={{ mt: 3 }} />
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}><Button variant='outlined' onClick={() => save()} disabled={saving}>Save notes</Button></Box>
      </Panel>

      <SectionHeader title='Eight-phase roadmap' description='Select a phase to review its objective, assignments, and advancement gate.' />
      <Grid container spacing={2}>
        {PHASES.map((phase) => {
          const saved = plan.phases.find((item) => item.phaseNumber === phase.number);
          const status = saved?.status || 'locked';
          const selected = plan.currentPhase === phase.number;
          return (
            <Grid item xs={12} md={6} key={phase.number}>
              <Panel component='article' interactive={selected} aria-current={selected ? 'step' : undefined} sx={{ height: '100%', borderColor: selected ? 'primary.main' : undefined }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                  {status === 'complete' ? <CheckIcon color='success' /> : status === 'locked' ? <LockIcon color='disabled' /> : <PlayArrowIcon color='primary' />}
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}><Typography variant='h6'>Phase {phase.number}: {phase.title}</Typography><StatusBadge label={status === 'complete' ? 'Complete' : status === 'current' ? 'Current' : 'Locked'} tone={status === 'complete' ? 'positive' : status === 'current' ? 'warning' : 'neutral'} /></Box>
                    <Typography variant='body2' color='text.secondary' sx={{ mt: 1 }}>{phase.objective}</Typography>
                    <Typography variant='subtitle2' sx={{ mt: 2, mb: 0.5 }}>Assignments</Typography>
                    {phase.assignments.map((assignment) => <Typography key={assignment} variant='body2' color='text.secondary'>• {assignment}</Typography>)}
                  </Box>
                </Box>
              </Panel>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
}
