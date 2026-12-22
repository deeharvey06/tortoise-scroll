import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArchiveIcon from '@mui/icons-material/ArchiveOutlined';
import ArrowDownIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpIcon from '@mui/icons-material/ArrowUpward';
import CheckIcon from '@mui/icons-material/CheckCircleOutline';
import PageHeader from '@/components/PageHeader';
import RefreshStatus from '@/components/ui/RefreshStatus';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  MetricCard,
  Panel,
  SectionHeader,
  StatusBadge,
} from '@/components/ui';
import * as planApi from '@/services/developmentPlanService';

const blankPlan = () => ({ name: '', description: '', status: 'active', active: true, phases: [] });

function blankPhase(index) {
  return {
    title: `Phase ${index + 1}`,
    description: '',
    objectives: [],
    learningObjectives: [],
    tasks: [],
    milestones: [],
    completionCriteria: [],
    status: index === 0 ? 'current' : 'upcoming',
    startDate: null,
    targetDate: null,
    completedAt: null,
    notes: '',
    lessonsLearned: '',
    reviewHistory: [],
  };
}

function normalizePlans(data) {
  if (Array.isArray(data)) return data;
  if (data?.phases) {
    return [{ _id: data._id || 'legacy', name: 'My Development Plan', description: '', status: 'active', active: true, ...data }];
  }
  return [];
}

export default function DevelopmentPlanPage() {
  const [plans, setPlans] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState('');
  const [planDialog, setPlanDialog] = useState(null);
  const [phaseDialog, setPhaseDialog] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = normalizePlans(await planApi.fetchDevelopmentPlans());
      setPlans(data);
      setSelectedId((current) => current || data.find((plan) => plan.active)?._id || data[0]?._id || null);
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const plan = useMemo(
    () => plans.find((item) => item._id === selectedId) || plans[0] || null,
    [plans, selectedId]
  );

  const persistPlan = async (nextPlan, message = 'Development plan saved') => {
    setSaving(true);
    setError(null);
    try {
      const saved = nextPlan._id
        ? await planApi.updateDevelopmentPlan(nextPlan._id, nextPlan)
        : await planApi.createDevelopmentPlan(nextPlan);
      setPlans((current) => nextPlan._id
        ? current.map((item) => item._id === saved._id ? saved : item)
        : [...current, saved]);
      setSelectedId(saved._id);
      setToast(message);
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || requestError.message);
      throw requestError;
    } finally {
      setSaving(false);
    }
  };

  const openPlanDialog = () => setPlanDialog(blankPlan());
  const openPhase = (phase) => setPhaseDialog({
    ...blankPhase(0),
    ...phase,
    objectives: (phase?.objectives || []).join('\n'),
    learningObjectives: (phase?.learningObjectives || []).join('\n'),
    milestones: (phase?.milestones || []).join('\n'),
    completionCriteria: (phase?.completionCriteria || []).join('\n'),
    tasks: (phase?.tasks || []).map((task) => ({ ...task })),
  });

  const addPhase = async () => {
    if (!plan) return;
    const phase = blankPhase(plan.phases?.length || 0);
    setPhaseDialog({ ...phase, objectives: '', learningObjectives: '', milestones: '', completionCriteria: '' });
  };

  const savePhase = async () => {
    if (!phaseDialog || !plan) return;
    const toLines = (value) => String(value || '').split('\n').map((line) => line.trim()).filter(Boolean);
    const savedPhase = {
      ...phaseDialog,
      objectives: toLines(phaseDialog.objectives),
      learningObjectives: toLines(phaseDialog.learningObjectives),
      milestones: toLines(phaseDialog.milestones),
      completionCriteria: toLines(phaseDialog.completionCriteria),
    };
    const exists = plan.phases?.some((phase) => phase._id === savedPhase._id);
    const phases = exists
      ? plan.phases.map((phase) => phase._id === savedPhase._id ? savedPhase : phase)
      : [...(plan.phases || []), savedPhase];
    await persistPlan({ ...plan, phases }, 'Phase saved');
    setPhaseDialog(null);
  };

  const reorderPhase = async (index, delta) => {
    const nextIndex = index + delta;
    if (!plan || nextIndex < 0 || nextIndex >= plan.phases.length) return;
    const phases = [...plan.phases];
    [phases[index], phases[nextIndex]] = [phases[nextIndex], phases[index]];
    await persistPlan({ ...plan, phases }, 'Phase order updated');
  };

  const completePhase = async (phase) => {
    const index = plan.phases.findIndex((item) => item._id === phase._id);
    const phases = plan.phases.map((item, itemIndex) =>
      item._id === phase._id
        ? { ...item, status: 'complete', completedAt: new Date().toISOString() }
        : itemIndex === index + 1 && item.status !== 'complete'
          ? { ...item, status: 'current' }
          : item
    );
    await persistPlan({ ...plan, phases, status: index === plan.phases.length - 1 ? 'completed' : plan.status }, 'Phase completed');
  };

  const archivePlan = async () => {
    if (!plan?._id) return;
    await planApi.archiveDevelopmentPlan(plan._id);
    setPlans((current) => current.map((item) => item._id === plan._id ? { ...item, status: 'archived', active: false } : item));
    setToast('Development plan archived');
  };

  if (loading) return <LoadingState label='Loading development plans…' skeletonRows={5} />;

  return (
    <Box>
      <RefreshStatus refreshing={saving} />
      <PageHeader
        eyebrow='Process development'
        title='Development Plan'
        description='Maintain multiple development plans and review flexible progress roadmaps.'
        actions={<Button variant='contained' startIcon={<AddIcon />} onClick={openPlanDialog}>New plan</Button>}
      />
      {error && <ErrorState compact message={error} sx={{ mb: 3 }} />}
      {toast && <Typography role='status' color='success.main' sx={{ mb: 2 }}>{toast}</Typography>}

      {plans.length === 0 ? (
        <EmptyState title='No development plans' description='Create a plan for a specific area of trading development.' action={<Button variant='contained' onClick={openPlanDialog}>Create plan</Button>} />
      ) : (
        <>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {plans.map((item) => (
              <Grid item xs={12} sm={6} md={4} key={item._id}>
                <Panel
                  interactive
                  onClick={() => setSelectedId(item._id)}
                  sx={{ cursor: 'pointer', borderColor: item._id === plan?._id ? 'primary.main' : undefined }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                    <Typography variant='h6'>{item.name}</Typography>
                    <StatusBadge label={item.status} tone={item.status === 'completed' ? 'positive' : item.status === 'archived' ? 'neutral' : 'warning'} />
                  </Box>
                  <Typography variant='body2' color='text.secondary' sx={{ mt: 1 }}>{item.description || 'No description'}</Typography>
                  <Typography variant='caption' color='text.secondary'>{item.phases?.length || 0} phases</Typography>
                </Panel>
              </Grid>
            ))}
          </Grid>

          {plan && (
            <>
              <Panel sx={{ mb: 3 }}>
                <SectionHeader
                  title={plan.name}
                  description={plan.description}
                  actions={
                    <Button color='inherit' startIcon={<ArchiveIcon />} onClick={archivePlan} disabled={saving || plan.status === 'archived'}>
                      Archive
                    </Button>
                  }
                />
                <Grid container spacing={2} sx={{ mt: 1 }}>
                  <Grid item xs={6} md={3}><MetricCard label='Current phases' value={(plan.phases || []).filter((phase) => phase.status === 'current').length} /></Grid>
                  <Grid item xs={6} md={3}><MetricCard label='Completed' value={(plan.phases || []).filter((phase) => phase.status === 'complete').length} /></Grid>
                  <Grid item xs={12} md={6}><Button onClick={addPhase} startIcon={<AddIcon />}>Add phase</Button></Grid>
                </Grid>
              </Panel>

              <Grid container spacing={2}>
                {(plan.phases || []).slice().sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)).map((phase, index) => (
                  <Grid item xs={12} md={6} key={phase._id || `${phase.title}-${index}`}>
                    <Panel interactive onClick={() => openPhase(phase)} sx={{ height: '100%' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                        <Typography variant='h6'>{phase.title}</Typography>
                        <StatusBadge label={phase.status} tone={phase.status === 'complete' ? 'positive' : phase.status === 'current' ? 'warning' : 'neutral'} />
                      </Box>
                      <Typography variant='body2' color='text.secondary' sx={{ mt: 1 }}>{phase.description || 'No description'}</Typography>
                      {phase.targetDate && <Typography variant='caption' color='text.secondary'>Target: {new Date(phase.targetDate).toLocaleDateString()}</Typography>}
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
                        <Box>
                          <IconButton aria-label='Move phase up' disabled={index === 0 || saving} onClick={(event) => { event.stopPropagation(); reorderPhase(index, -1); }}><ArrowUpIcon /></IconButton>
                          <IconButton aria-label='Move phase down' disabled={index === plan.phases.length - 1 || saving} onClick={(event) => { event.stopPropagation(); reorderPhase(index, 1); }}><ArrowDownIcon /></IconButton>
                        </Box>
                        {phase.status === 'current' && (
                          <Button size='small' startIcon={<CheckIcon />} onClick={(event) => { event.stopPropagation(); completePhase(phase); }} disabled={saving}>Complete</Button>
                        )}
                      </Box>
                    </Panel>
                  </Grid>
                ))}
              </Grid>
            </>
          )}
        </>
      )}

      <Dialog open={Boolean(planDialog)} onClose={() => setPlanDialog(null)} fullWidth maxWidth='sm'>
        <DialogTitle>New development plan</DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          <TextField fullWidth label='Plan name' value={planDialog?.name || ''} onChange={(event) => setPlanDialog({ ...planDialog, name: event.target.value })} sx={{ mb: 2 }} />
          <TextField fullWidth multiline minRows={3} label='Description' value={planDialog?.description || ''} onChange={(event) => setPlanDialog({ ...planDialog, description: event.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPlanDialog(null)}>Cancel</Button>
          <Button variant='contained' disabled={!planDialog?.name?.trim() || saving} onClick={async () => {
            await persistPlan(planDialog);
            setPlanDialog(null);
          }}>Create</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(phaseDialog)} onClose={() => setPhaseDialog(null)} fullWidth maxWidth='sm'>
        <DialogTitle>{phaseDialog?._id ? 'Review phase' : 'Add phase'}</DialogTitle>
        <DialogContent sx={{ pt: '12px !important', display: 'grid', gap: 2 }}>
          <TextField label='Phase title' value={phaseDialog?.title || ''} onChange={(event) => setPhaseDialog({ ...phaseDialog, title: event.target.value })} />
          <TextField multiline minRows={2} label='Description' value={phaseDialog?.description || ''} onChange={(event) => setPhaseDialog({ ...phaseDialog, description: event.target.value })} />
          <TextField select label='Status' value={phaseDialog?.status || 'upcoming'} onChange={(event) => setPhaseDialog({ ...phaseDialog, status: event.target.value })}>
            {['upcoming', 'current', 'complete', 'archived'].map((status) => <MenuItem key={status} value={status}>{status}</MenuItem>)}
          </TextField>
          <TextField multiline minRows={3} label='Objectives (one per line)' value={phaseDialog?.objectives || ''} onChange={(event) => setPhaseDialog({ ...phaseDialog, objectives: event.target.value })} />
          <TextField multiline minRows={3} label='Learning objectives (one per line)' value={phaseDialog?.learningObjectives || ''} onChange={(event) => setPhaseDialog({ ...phaseDialog, learningObjectives: event.target.value })} />
          <TextField multiline minRows={3} label='Milestones (one per line)' value={phaseDialog?.milestones || ''} onChange={(event) => setPhaseDialog({ ...phaseDialog, milestones: event.target.value })} />
          <TextField multiline minRows={3} label='Completion criteria (one per line)' value={phaseDialog?.completionCriteria || ''} onChange={(event) => setPhaseDialog({ ...phaseDialog, completionCriteria: event.target.value })} />
          <TextField type='date' label='Start date' InputLabelProps={{ shrink: true }} value={phaseDialog?.startDate ? String(phaseDialog.startDate).slice(0, 10) : ''} onChange={(event) => setPhaseDialog({ ...phaseDialog, startDate: event.target.value || null })} />
          <TextField type='date' label='Target date' InputLabelProps={{ shrink: true }} value={phaseDialog?.targetDate ? String(phaseDialog.targetDate).slice(0, 10) : ''} onChange={(event) => setPhaseDialog({ ...phaseDialog, targetDate: event.target.value || null })} />
          <TextField multiline minRows={3} label='Notes' value={phaseDialog?.notes || ''} onChange={(event) => setPhaseDialog({ ...phaseDialog, notes: event.target.value })} />
          <TextField multiline minRows={3} label='Lessons learned' value={phaseDialog?.lessonsLearned || ''} onChange={(event) => setPhaseDialog({ ...phaseDialog, lessonsLearned: event.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPhaseDialog(null)}>Cancel</Button>
          <Button variant='contained' disabled={!phaseDialog?.title?.trim() || saving} onClick={savePhase}>Save phase</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
