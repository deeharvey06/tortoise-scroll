import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  Checkbox,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Select,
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

const blankPlan = () => ({
  name: '',
  description: '',
  status: 'active',
  active: true,
  phases: [],
});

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
    return [
      {
        _id: data._id || 'legacy',
        name: 'My Development Plan',
        description: '',
        status: 'active',
        active: true,
        ...data,
      },
    ];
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
  const [taskDraft, setTaskDraft] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = normalizePlans(await planApi.fetchDevelopmentPlans());
      setPlans(data);
      setSelectedId(
        (current) =>
          current ||
          data.find((plan) => plan.active)?._id ||
          data[0]?._id ||
          null
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message || requestError.message
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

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
      setPlans((current) =>
        nextPlan._id
          ? current.map((item) => (item._id === saved._id ? saved : item))
          : [...current, saved]
      );
      setSelectedId(saved._id);
      setToast(message);
      return saved;
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message || requestError.message
      );
      return null;
    } finally {
      setSaving(false);
    }
  };

  const openPlanDialog = () => setPlanDialog(blankPlan());
  const openPhase = (phase) =>
    setPhaseDialog({
      ...blankPhase(0),
      ...phase,
      objectives: (phase?.objectives || []).join('\n'),
      learningObjectives: (phase?.learningObjectives || []).join('\n'),
      milestones: (phase?.milestones || []).join('\n'),
      completionCriteria: (phase?.completionCriteria || []).join('\n'),
      tasks: (phase?.tasks || []).map((task) => ({ ...task })),
    });
  const closePhase = () => {
    setPhaseDialog(null);
    setTaskDraft('');
  };

  const addPhase = async () => {
    if (!plan) return;
    const phase = blankPhase(plan.phases?.length || 0);
    setPhaseDialog({
      ...phase,
      objectives: '',
      learningObjectives: '',
      milestones: '',
      completionCriteria: '',
    });
  };

  const savePhase = async () => {
    if (!phaseDialog || !plan) return;
    const toLines = (value) =>
      String(value || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
    const savedPhase = {
      ...phaseDialog,
      objectives: toLines(phaseDialog.objectives),
      learningObjectives: toLines(phaseDialog.learningObjectives),
      milestones: toLines(phaseDialog.milestones),
      completionCriteria: toLines(phaseDialog.completionCriteria),
    };
    const exists = plan.phases?.some((phase) => phase._id === savedPhase._id);
    const phases = exists
      ? plan.phases.map((phase) =>
          phase._id === savedPhase._id ? savedPhase : phase
        )
      : [...(plan.phases || []), savedPhase];
    const savedPlan = await persistPlan({ ...plan, phases }, 'Phase saved');
    if (!savedPlan) return;
    closePhase();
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
    await persistPlan(
      {
        ...plan,
        phases,
        status: index === plan.phases.length - 1 ? 'completed' : plan.status,
      },
      'Phase completed'
    );
  };

  const archivePlan = async () => {
    if (!plan?._id) return;
    await planApi.archiveDevelopmentPlan(plan._id);
    setPlans((current) =>
      current.map((item) =>
        item._id === plan._id
          ? { ...item, status: 'archived', active: false }
          : item
      )
    );
    setToast('Development plan archived');
  };

  if (loading)
    return <LoadingState label='Loading development plans…' skeletonRows={5} />;

  return (
    <Box>
      <RefreshStatus refreshing={saving} />
      <PageHeader
        eyebrow='Process development'
        title='Development Plan'
        description='Maintain multiple development plans and review flexible progress roadmaps.'
        actions={
          <Button
            variant='contained'
            startIcon={<AddIcon />}
            onClick={openPlanDialog}
          >
            New plan
          </Button>
        }
      />
      {error && <ErrorState compact message={error} sx={{ mb: 3 }} />}
      {toast && (
        <Typography role='status' color='success.main' sx={{ mb: 2 }}>
          {toast}
        </Typography>
      )}

      {plans.length === 0 ? (
        <EmptyState
          title='No development plans'
          description='Create a plan for a specific area of trading development.'
          action={
            <Button variant='contained' onClick={openPlanDialog}>
              Create plan
            </Button>
          }
        />
      ) : (
        <>
          <Panel sx={{ mb: 3 }}>
            <Grid container spacing={2} alignItems='center'>
              <Grid item xs={12} md={6}>
                <Typography variant='caption' color='text.secondary'>
                  Development plan
                </Typography>
                <Select
                  fullWidth
                  size='small'
                  value={plan?._id || ''}
                  onChange={(event) => setSelectedId(event.target.value)}
                  sx={{ mt: 0.5 }}
                >
                  {plans.map((item) => (
                    <MenuItem key={item._id} value={item._id}>
                      {item.name} — {item.status}
                    </MenuItem>
                  ))}
                </Select>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant='body2' color='text.secondary'>
                  {plan?.description || 'No plan description'}
                </Typography>
              </Grid>
            </Grid>
          </Panel>

          {plan && (
            <>
              <Panel sx={{ mb: 3 }}>
                <SectionHeader
                  title={plan.name}
                  description={plan.description}
                  actions={
                    <Button
                      color='inherit'
                      startIcon={<ArchiveIcon />}
                      onClick={archivePlan}
                      disabled={saving || plan.status === 'archived'}
                    >
                      Archive
                    </Button>
                  }
                />
                <Grid container spacing={2} sx={{ mt: 1 }}>
                  <Grid item xs={6} md={3}>
                    <MetricCard
                      label='Phases'
                      value={(plan.phases || []).length}
                    />
                  </Grid>
                  <Grid item xs={6} md={3}>
                    <MetricCard
                      label='Completed'
                      value={
                        (plan.phases || []).filter(
                          (phase) => phase.status === 'complete'
                        ).length
                      }
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Button onClick={addPhase} startIcon={<AddIcon />}>
                      Add phase
                    </Button>
                  </Grid>
                </Grid>
              </Panel>

              {[
                ['Current phase', 'current'],
                ['Upcoming phases', 'upcoming'],
                ['Completed phases', 'complete'],
              ].map(([title, status]) => {
                const sorted = (plan.phases || [])
                  .slice()
                  .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
                const phases = sorted.filter(
                  (phase) => phase.status === status
                );
                return (
                  <Box key={status} sx={{ mb: 3 }}>
                    <SectionHeader
                      title={title}
                      description={`${phases.length} phase${phases.length === 1 ? '' : 's'}`}
                    />
                    {phases.length === 0 ? (
                      <Typography
                        variant='body2'
                        color='text.secondary'
                        sx={{ mt: 1 }}
                      >
                        No {title.toLowerCase()}.
                      </Typography>
                    ) : (
                      <Grid container spacing={2} sx={{ mt: 0 }}>
                        {phases.map((phase) => {
                          const index = sorted.findIndex(
                            (item) => item._id === phase._id
                          );
                          const completedTasks = (phase.tasks || []).filter(
                            (task) => task.complete
                          ).length;
                          const taskCount = (phase.tasks || []).length;
                          return (
                            <Grid
                              item
                              xs={12}
                              md={6}
                              key={phase._id || `${phase.title}-${index}`}
                            >
                              <Panel
                                interactive
                                onClick={() => openPhase(phase)}
                                sx={{ height: '100%' }}
                              >
                                <Box
                                  sx={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    gap: 1,
                                  }}
                                >
                                  <Typography variant='h6'>
                                    {phase.title}
                                  </Typography>
                                  <StatusBadge
                                    label={
                                      status === 'complete'
                                        ? 'Complete'
                                        : status === 'current'
                                          ? 'Current'
                                          : 'Upcoming'
                                    }
                                    tone={
                                      status === 'complete'
                                        ? 'positive'
                                        : status === 'current'
                                          ? 'warning'
                                          : 'neutral'
                                    }
                                  />
                                </Box>
                                <Typography
                                  variant='body2'
                                  color='text.secondary'
                                  sx={{ mt: 1 }}
                                >
                                  {phase.description || 'No description'}
                                </Typography>
                                {taskCount > 0 && (
                                  <Typography
                                    variant='caption'
                                    color='text.secondary'
                                  >
                                    {completedTasks} / {taskCount} tasks
                                    complete
                                  </Typography>
                                )}
                                {phase.targetDate && (
                                  <Typography
                                    variant='caption'
                                    color='text.secondary'
                                    sx={{ display: 'block' }}
                                  >
                                    Target:{' '}
                                    {new Date(
                                      phase.targetDate
                                    ).toLocaleDateString()}
                                  </Typography>
                                )}
                                <Box
                                  sx={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    mt: 2,
                                  }}
                                >
                                  <Box>
                                    <IconButton
                                      aria-label='Move phase up'
                                      disabled={index <= 0 || saving}
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        reorderPhase(sorted.indexOf(phase), -1);
                                      }}
                                    >
                                      <ArrowUpIcon />
                                    </IconButton>
                                    <IconButton
                                      aria-label='Move phase down'
                                      disabled={
                                        index >= sorted.length - 1 || saving
                                      }
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        reorderPhase(sorted.indexOf(phase), 1);
                                      }}
                                    >
                                      <ArrowDownIcon />
                                    </IconButton>
                                  </Box>
                                  {phase.status === 'current' && (
                                    <Button
                                      size='small'
                                      startIcon={<CheckIcon />}
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        completePhase(phase);
                                      }}
                                      disabled={saving}
                                    >
                                      Complete
                                    </Button>
                                  )}
                                </Box>
                              </Panel>
                            </Grid>
                          );
                        })}
                      </Grid>
                    )}
                  </Box>
                );
              })}
            </>
          )}
        </>
      )}

      <Dialog
        open={Boolean(planDialog)}
        onClose={() => setPlanDialog(null)}
        fullWidth
        maxWidth='sm'
      >
        <DialogTitle>New development plan</DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          <TextField
            fullWidth
            label='Plan name'
            value={planDialog?.name || ''}
            onChange={(event) =>
              setPlanDialog({ ...planDialog, name: event.target.value })
            }
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            multiline
            minRows={3}
            label='Description'
            value={planDialog?.description || ''}
            onChange={(event) =>
              setPlanDialog({ ...planDialog, description: event.target.value })
            }
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPlanDialog(null)}>Cancel</Button>
          <Button
            variant='contained'
            disabled={!planDialog?.name?.trim() || saving}
            onClick={async () => {
              const savedPlan = await persistPlan(planDialog);
              if (savedPlan) setPlanDialog(null);
            }}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Drawer
        anchor='right'
        open={Boolean(phaseDialog)}
        onClose={closePhase}
        sx={{ zIndex: (theme) => theme.zIndex.modal }}
        PaperProps={{
          sx: { width: { xs: '100%', sm: 480 }, p: 3 },
        }}
      >
        <Typography component='h2' variant='h5' sx={{ mb: 2 }}>
          {phaseDialog?._id ? 'Review phase' : 'Add phase'}
        </Typography>
        <Box sx={{ display: 'grid', gap: 2 }}>
          <TextField
            label='Phase title'
            value={phaseDialog?.title || ''}
            onChange={(event) =>
              setPhaseDialog({ ...phaseDialog, title: event.target.value })
            }
          />
          <TextField
            multiline
            minRows={2}
            label='Description'
            value={phaseDialog?.description || ''}
            onChange={(event) =>
              setPhaseDialog({
                ...phaseDialog,
                description: event.target.value,
              })
            }
          />
          <TextField
            select
            label='Status'
            value={phaseDialog?.status || 'upcoming'}
            onChange={(event) =>
              setPhaseDialog({ ...phaseDialog, status: event.target.value })
            }
          >
            {['upcoming', 'current', 'complete', 'archived'].map((status) => (
              <MenuItem key={status} value={status}>
                {status}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            multiline
            minRows={3}
            label='Objectives (one per line)'
            value={phaseDialog?.objectives || ''}
            onChange={(event) =>
              setPhaseDialog({ ...phaseDialog, objectives: event.target.value })
            }
          />
          <TextField
            multiline
            minRows={3}
            label='Learning objectives (one per line)'
            value={phaseDialog?.learningObjectives || ''}
            onChange={(event) =>
              setPhaseDialog({
                ...phaseDialog,
                learningObjectives: event.target.value,
              })
            }
          />
          <TextField
            multiline
            minRows={3}
            label='Milestones (one per line)'
            value={phaseDialog?.milestones || ''}
            onChange={(event) =>
              setPhaseDialog({ ...phaseDialog, milestones: event.target.value })
            }
          />
          <TextField
            multiline
            minRows={3}
            label='Completion criteria (one per line)'
            value={phaseDialog?.completionCriteria || ''}
            onChange={(event) =>
              setPhaseDialog({
                ...phaseDialog,
                completionCriteria: event.target.value,
              })
            }
          />
          <TextField
            type='date'
            label='Start date'
            InputLabelProps={{ shrink: true }}
            value={
              phaseDialog?.startDate
                ? String(phaseDialog.startDate).slice(0, 10)
                : ''
            }
            onChange={(event) =>
              setPhaseDialog({
                ...phaseDialog,
                startDate: event.target.value || null,
              })
            }
          />
          <TextField
            type='date'
            label='Target date'
            InputLabelProps={{ shrink: true }}
            value={
              phaseDialog?.targetDate
                ? String(phaseDialog.targetDate).slice(0, 10)
                : ''
            }
            onChange={(event) =>
              setPhaseDialog({
                ...phaseDialog,
                targetDate: event.target.value || null,
              })
            }
          />
          <Typography variant='subtitle2'>Tasks</Typography>
          {(phaseDialog?.tasks || []).map((task, index) => (
            <FormControlLabel
              key={`${task.title}-${index}`}
              control={
                <Checkbox
                  checked={Boolean(task.complete)}
                  onChange={(event) =>
                    setPhaseDialog((current) => ({
                      ...current,
                      tasks: current.tasks.map((item, taskIndex) =>
                        taskIndex === index
                          ? { ...item, complete: event.target.checked }
                          : item
                      ),
                    }))
                  }
                />
              }
              label={task.title}
            />
          ))}
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              fullWidth
              size='small'
              label='New task'
              value={taskDraft}
              onChange={(event) => setTaskDraft(event.target.value)}
            />
            <Button
              variant='outlined'
              disabled={!taskDraft.trim()}
              onClick={() => {
                setPhaseDialog((current) => ({
                  ...current,
                  tasks: [
                    ...(current.tasks || []),
                    { title: taskDraft.trim(), complete: false },
                  ],
                }));
                setTaskDraft('');
              }}
            >
              Add
            </Button>
          </Box>
          <TextField
            multiline
            minRows={3}
            label='Notes'
            value={phaseDialog?.notes || ''}
            onChange={(event) =>
              setPhaseDialog({ ...phaseDialog, notes: event.target.value })
            }
          />
          <TextField
            multiline
            minRows={3}
            label='Lessons learned'
            value={phaseDialog?.lessonsLearned || ''}
            onChange={(event) =>
              setPhaseDialog({
                ...phaseDialog,
                lessonsLearned: event.target.value,
              })
            }
          />
        </Box>
        <Box
          sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}
        >
          <Button onClick={closePhase}>Cancel</Button>
          <Button
            variant='contained'
            disabled={!phaseDialog?.title?.trim() || saving}
            onClick={savePhase}
          >
            Save phase
          </Button>
        </Box>
      </Drawer>
    </Box>
  );
}
