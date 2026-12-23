import { RootOnly } from '@/components/auth/RouteGuards';
import useInitialLoading from '@/hooks/useInitialLoading';
import RefreshStatus from '@/components/ui/RefreshStatus';
import { useSearchParams } from 'react-router-dom';
import { Link as RouterLink } from 'react-router-dom';
import { routes } from '@/config/routes';
import { useCallback, useEffect, useState } from 'react';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import AddPhotoIcon from '@mui/icons-material/AddPhotoAlternateOutlined';
import CircularProgress from '@mui/material/CircularProgress';
import { format } from 'date-fns';

import PageHeader from '@/components/PageHeader';

import PreparationEditor, {
  PreparationSummary,
} from '@/pages/Knowledge/PreparationEditor';

import * as journalApi from '@/services/journalService';
import {
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  Panel,
  StatusBadge,
} from '@/components/ui';

const TYPES = [
  { value: 'pre-market', label: 'Pre-Market Plan' },
  { value: 'daily', label: 'Daily Journal' },
  { value: 'post-market', label: 'Post-Market Review' },
  { value: 'chart-review', label: 'End-of-Day Chart Review' },
  { value: 'weekly', label: 'Weekly Review' },
  { value: 'monthly', label: 'Monthly Review' },
  { value: 'freeform', label: 'Free-form Note' },
];

const TYPE_TONES = {
  'pre-market': 'info',
  daily: 'neutral',
  'post-market': 'warning',
  'chart-review': 'warning',
  weekly: 'positive',
  monthly: 'positive',
  freeform: 'neutral',
};

const PRE_MARKET_FIELDS = [
  ['market', 'Market'],
  ['bias', 'Bias'],
  ['keyLevels', 'Key Levels'],
  ['expectedSetups', 'Expected Setups'],
  ['invalidation', 'Invalidation'],
  ['riskLimit', 'Risk Limit'],
  ['maxTrades', 'Maximum Trades'],
  ['mentalState', 'Mental State'],
];

const POST_MARKET_FIELDS = [
  ['wentWell', 'What went well?'],
  ['wentPoorly', 'What went poorly?'],
  ['bestTrade', 'Best trade'],
  ['worstTrade', 'Worst trade'],
  ['mistakes', 'Mistakes'],
  ['followedPlan', 'Did I follow my plan?'],
  ['changeTomorrow', 'What will I change tomorrow?'],
];

function buildTemplateContent(fields, values) {
  return fields
    .map(([key, label]) => `${label}:\n${values[key] || ''}`)
    .join('\n\n');
}

function emptyTemplateValues(fields) {
  return Object.fromEntries(fields.map(([key]) => [key, '']));
}

export default function JournalPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const initialLoading = useInitialLoading(loading);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [typeFilter, setTypeFilter] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pendingScreenshots, setPendingScreenshots] = useState([]);

  const [form, setForm] = useState({
    type: 'daily',
    title: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    content: '',
  });
  const [templateValues, setTemplateValues] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await journalApi.fetchEntries(
        typeFilter ? { type: typeFilter } : {}
      );
      setEntries(data);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.message ||
          'Failed to load journal entries'
      );
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const [searchParams] = useSearchParams();
  const focusId = searchParams.get('focus');
  useEffect(() => {
    if (!focusId) return;
    let active = true;
    journalApi
      .fetchEntry(focusId)
      .then((entry) => {
        if (!active) return;
        setEditingEntry(entry);
        setForm({
          type: entry.type,
          title: entry.title || '',
          date: format(new Date(entry.date), 'yyyy-MM-dd'),
          content: entry.content || '',
          preparation: entry.preparation,
        });
        setTemplateValues(entry.chartReview || {});
        setPendingScreenshots([]);
        setDialogOpen(true);
      })
      .catch(() => {
        if (active) setError('Selected Scroll entry is unavailable.');
      });
    return () => {
      active = false;
    };
  }, [focusId]);

  const templateFieldsFor = (type) => {
    if (type === 'pre-market') return PRE_MARKET_FIELDS;
    if (type === 'post-market' || type === 'chart-review')
      return POST_MARKET_FIELDS;
    return null;
  };

  const openCreate = (type = 'daily') => {
    setEditingEntry(null);
    const fields = templateFieldsFor(type);
    setForm({
      type,
      title: '',
      date: format(new Date(), 'yyyy-MM-dd'),
      content: '',
    });
    setTemplateValues(fields ? emptyTemplateValues(fields) : {});
    setPendingScreenshots([]);
    setDialogOpen(true);
  };

  const openEdit = (entry) => {
    setEditingEntry(entry);
    setForm({
      type: entry.type,
      title: entry.title || '',
      date: format(new Date(entry.date), 'yyyy-MM-dd'),
      content: entry.content || '',
      preparation: entry.preparation,
    });
    setTemplateValues(entry.chartReview || {});
    setPendingScreenshots([]);
    setDialogOpen(true);
  };

  const handleTypeChange = (type) => {
    const fields = templateFieldsFor(type);
    setForm((f) => ({ ...f, type }));
    setTemplateValues(fields ? emptyTemplateValues(fields) : {});
    setPendingScreenshots([]);
  };

  const handleSave = async () => {
    const fields = templateFieldsFor(form.type);
    const content =
      fields && !editingEntry && form.type !== 'chart-review'
        ? buildTemplateContent(fields, templateValues)
        : form.content;
    const payload = {
      type: form.type,
      title: form.title,
      date: new Date(form.date).toISOString(),
      content,
      ...(form.type === 'chart-review' ? { chartReview: templateValues } : {}),
      ...(form.type === 'pre-market' && form.preparation
        ? { preparation: form.preparation }
        : {}),
    };
    setSaving(true);
    try {
      let savedEntry;
      if (editingEntry) {
        savedEntry = await journalApi.updateEntry(editingEntry._id, payload);
      } else {
        savedEntry = await journalApi.createEntry(payload);
        setEditingEntry(savedEntry);
      }
      for (const screenshot of pendingScreenshots) {
        savedEntry = await journalApi.uploadScreenshot(
          savedEntry._id,
          screenshot.file,
          screenshot.caption
        );
        setEditingEntry(savedEntry);
        setPendingScreenshots((pending) =>
          pending.filter((item) => item !== screenshot)
        );
      }
      setToast(editingEntry ? 'Entry updated' : 'Entry created');
      setDialogOpen(false);
      await load();
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.message ||
          'Failed to save entry'
      );
    } finally {
      setSaving(false);
    }
  };

  const updateScreenshotCaption = async (entryId, screenshotId, caption) => {
    try {
      const updatedEntry = await journalApi.updateScreenshotCaption(
        entryId,
        screenshotId,
        caption
      );
      setEditingEntry(updatedEntry);
      setEntries((current) =>
        current.map((entry) =>
          entry._id === updatedEntry._id ? updatedEntry : entry
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.message ||
          'Failed to update screenshot caption'
      );
    }
  };

  const removeScreenshot = async (entryId, screenshotId) => {
    try {
      const updatedEntry = await journalApi.deleteScreenshot(
        entryId,
        screenshotId
      );
      setEditingEntry(updatedEntry);
      setEntries((current) =>
        current.map((entry) =>
          entry._id === updatedEntry._id ? updatedEntry : entry
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.message ||
          'Failed to delete screenshot'
      );
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await journalApi.deleteEntry(deleteTarget._id);
      setToast('Entry deleted');
      setDeleteTarget(null);
      load();
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.message ||
          'Failed to delete entry'
      );
    }
  };

  const activeFields = templateFieldsFor(form.type);

  return (
    <Box sx={{ maxWidth: 1120, mx: 'auto' }}>
      <PageHeader
        eyebrow='Journal archive'
        title='The Scroll'
        description='A permanent chronological record of preparation, decisions, lessons, and progress.'
        actions={
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
            }}
          >
            <TextField
              select
              size='small'
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              sx={{ width: { xs: '100%', sm: 'auto' }, minWidth: { sm: 180 } }}
              label='Filter by type'
            >
              <MenuItem value=''>All types</MenuItem>
              {TYPES.map((t) => (
                <MenuItem key={t.value} value={t.value}>
                  {t.label}
                </MenuItem>
              ))}
            </TextField>
            <Button
              variant='contained'
              size='small'
              startIcon={<AddIcon />}
              onClick={() => openCreate('daily')}
            >
              New entry
            </Button>
            <Button
              component={RouterLink}
              to={routes.dailyProcess}
              variant='outlined'
              size='small'
            >
              Daily process
            </Button>
          </Box>
        }
      />

      {error && (
        <ErrorState
          compact
          message={error}
          onClose={() => setError(null)}
          sx={{ mb: 4 }}
        />
      )}
      {toast && (
        <Alert severity='success' onClose={() => setToast(null)} sx={{ mb: 2 }}>
          {toast}
        </Alert>
      )}

      <Panel sx={{ mb: 5 }}>
        <Typography variant='overline' color='text.secondary'>
          Begin a record
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
          <Button
            size='small'
            variant='outlined'
            onClick={() => openCreate('pre-market')}
          >
            Pre-market plan
          </Button>
          <Button
            size='small'
            variant='outlined'
            onClick={() => openCreate('post-market')}
          >
            Post-market review
          </Button>
          <Button
            size='small'
            variant='outlined'
            onClick={() => openCreate('chart-review')}
          >
            End-of-day chart review
          </Button>
          <Button
            size='small'
            variant='text'
            onClick={() => openCreate('weekly')}
          >
            Weekly review
          </Button>
          <Button
            size='small'
            variant='text'
            onClick={() => openCreate('monthly')}
          >
            Monthly review
          </Button>
        </Box>
      </Panel>

      <RefreshStatus refreshing={loading && !initialLoading} />
      {initialLoading ? (
        <LoadingState label='Opening The Scroll…' skeletonRows={4} />
      ) : entries.length === 0 ? (
        <EmptyState
          title='The Scroll is ready'
          description={
            typeFilter
              ? 'No entries match this type. Choose another filter or add a new entry.'
              : 'Record your first plan, review, or lesson to begin your trading history.'
          }
          action={
            <Button variant='contained' onClick={() => openCreate('daily')}>
              Create entry
            </Button>
          }
        />
      ) : (
        <Box
          component='section'
          aria-label='Journal chronology'
          sx={{
            position: 'relative',
            '&::before': {
              content: '""',
              position: 'absolute',
              left: { xs: 17, sm: 91 },
              top: 12,
              bottom: 12,
              width: '1px',
              bgcolor: 'divider',
            },
          }}
        >
          {entries.map((entry, index) => {
            const entryDate = new Date(entry.date);
            const typeLabel =
              TYPES.find((type) => type.value === entry.type)?.label ||
              entry.type;
            return (
              <Box
                key={entry._id}
                sx={{
                  position: 'relative',
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '36px minmax(0, 1fr)',
                    sm: '72px 20px minmax(0, 1fr)',
                  },
                  gap: { xs: 1.5, sm: 2 },
                  mb: index === entries.length - 1 ? 0 : 3,
                }}
              >
                <Box
                  sx={{
                    display: { xs: 'none', sm: 'block' },
                    pt: 1.5,
                    textAlign: 'right',
                  }}
                >
                  <Typography
                    variant='caption'
                    className='mono-data'
                    color='text.secondary'
                  >
                    {format(entryDate, 'MMM')}
                  </Typography>
                  <Typography variant='h6' className='mono-data'>
                    {format(entryDate, 'd')}
                  </Typography>
                  <Typography
                    variant='caption'
                    className='mono-data'
                    color='text.muted'
                  >
                    {format(entryDate, 'yyyy')}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    width: 11,
                    height: 11,
                    borderRadius: '50%',
                    bgcolor: 'primary.main',
                    border: '3px solid',
                    borderColor: 'background.default',
                    boxSizing: 'content-box',
                    mt: 2,
                    ml: { xs: 1, sm: 0 },
                    zIndex: 1,
                  }}
                />
                <Panel interactive sx={{ p: { xs: 2.5, sm: 3.5 } }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 2,
                      mb: 2,
                    }}
                  >
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                          flexWrap: 'wrap',
                          mb: 1,
                        }}
                      >
                        <StatusBadge
                          label={typeLabel}
                          tone={TYPE_TONES[entry.type]}
                        />
                        <Typography
                          variant='caption'
                          className='mono-data'
                          color='text.secondary'
                          sx={{ display: { sm: 'none' } }}
                        >
                          {format(entryDate, 'MMM d, yyyy')}
                        </Typography>
                      </Box>
                      <Typography variant='h6' component='h2'>
                        {entry.title || typeLabel}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex' }}>
                      <IconButton
                        size='small'
                        aria-label='Edit entry'
                        onClick={() => openEdit(entry)}
                      >
                        <EditIcon fontSize='small' />
                      </IconButton>
                      <IconButton
                        size='small'
                        aria-label='Delete entry'
                        onClick={() => setDeleteTarget(entry)}
                      >
                        <DeleteIcon fontSize='small' />
                      </IconButton>
                    </Box>
                  </Box>
                  {entry.type === 'chart-review' ? (
                    <Box sx={{ display: 'grid', gap: 1 }}>
                      {POST_MARKET_FIELDS.map(([key, label]) =>
                        entry.chartReview?.[key] ? (
                          <Typography
                            key={key}
                            variant='body2'
                            color='text.secondary'
                            sx={{ whiteSpace: 'pre-line', lineHeight: 1.75 }}
                          >
                            <strong>{label}</strong> {entry.chartReview[key]}
                          </Typography>
                        ) : null
                      )}
                    </Box>
                  ) : (
                    <Typography
                      component='div'
                      variant='body2'
                      color='text.secondary'
                      sx={{
                        whiteSpace: 'pre-line',
                        display: '-webkit-box',
                        WebkitLineClamp: 5,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        lineHeight: 1.75,
                      }}
                    >
                      {entry.content || 'No content recorded.'}
                    </Typography>
                  )}
                  {!!entry.screenshots?.length && (
                    <Grid container spacing={1} sx={{ mt: 1 }}>
                      {entry.screenshots.map((screenshot) => (
                        <Grid item xs={6} sm={4} key={screenshot._id}>
                          <Box
                            component='img'
                            src={screenshot.url}
                            alt={screenshot.caption || 'Chart screenshot'}
                            sx={{
                              width: '100%',
                              aspectRatio: '16 / 10',
                              objectFit: 'cover',
                              borderRadius: 1,
                              border: 1,
                              borderColor: 'divider',
                            }}
                          />
                          {screenshot.caption && (
                            <Typography
                              variant='caption'
                              color='text.secondary'
                            >
                              {screenshot.caption}
                            </Typography>
                          )}
                        </Grid>
                      ))}
                    </Grid>
                  )}
                  <PreparationSummary value={entry.preparation} />
                </Panel>
              </Box>
            );
          })}
        </Box>
      )}

      <Dialog
        open={dialogOpen}
        onClose={() => !saving && setDialogOpen(false)}
        maxWidth={form.type === 'chart-review' ? 'md' : 'sm'}
        fullWidth
      >
        <DialogTitle>
          {form.type === 'chart-review'
            ? `${editingEntry ? 'Edit' : 'New'} End-of-Day Chart Review`
            : editingEntry
              ? 'Edit entry'
              : 'New journal entry'}
        </DialogTitle>
        <DialogContent dividers>
          {error && (
            <Alert
              severity='error'
              onClose={() => setError(null)}
              sx={{ mb: 2 }}
            >
              {error}
            </Alert>
          )}
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <TextField
                select
                label='Type'
                fullWidth
                size='small'
                value={form.type}
                onChange={(e) => handleTypeChange(e.target.value)}
                disabled={!!editingEntry}
              >
                {TYPES.map((t) => (
                  <MenuItem key={t.value} value={t.value}>
                    {t.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={6}>
              <TextField
                label='Date'
                type='date'
                fullWidth
                size='small'
                InputLabelProps={{ shrink: true }}
                value={form.date}
                onChange={(e) =>
                  setForm((f) => ({ ...f, date: e.target.value }))
                }
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label='Title (optional)'
                fullWidth
                size='small'
                value={form.title}
                onChange={(e) =>
                  setForm((f) => ({ ...f, title: e.target.value }))
                }
              />
            </Grid>

            {form.type === 'chart-review' || (activeFields && !editingEntry) ? (
              activeFields.map(([key, label]) => (
                <Grid item xs={12} key={key}>
                  <TextField
                    label={label}
                    fullWidth
                    size='small'
                    multiline={[
                      'expectedSetups',
                      'mistakes',
                      'wentWell',
                      'wentPoorly',
                    ].includes(key)}
                    minRows={
                      key === 'expectedSetups' || key === 'mistakes' ? 2 : 1
                    }
                    value={templateValues[key] || ''}
                    onChange={(e) =>
                      setTemplateValues((v) => ({
                        ...v,
                        [key]: e.target.value,
                      }))
                    }
                  />
                </Grid>
              ))
            ) : (
              <Grid item xs={12}>
                <TextField
                  label='Content'
                  fullWidth
                  multiline
                  minRows={8}
                  size='small'
                  value={form.content}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, content: e.target.value }))
                  }
                />
              </Grid>
            )}
          </Grid>
          {form.type === 'chart-review' && (
            <Box sx={{ mt: 3 }}>
              <Typography variant='subtitle2' sx={{ mb: 1 }}>
                Chart screenshots
              </Typography>
              <Button
                component='label'
                size='small'
                variant='outlined'
                startIcon={<AddPhotoIcon />}
              >
                Add chart screenshots
                <input
                  hidden
                  type='file'
                  accept='image/*'
                  multiple
                  onChange={(event) => {
                    const files = Array.from(event.target.files || []);
                    setPendingScreenshots((pending) => [
                      ...pending,
                      ...files.map((file) => ({ file, caption: '' })),
                    ]);
                    event.target.value = '';
                  }}
                />
              </Button>
              {!!pendingScreenshots.length && (
                <Grid container spacing={1.5} sx={{ mt: 1 }}>
                  {pendingScreenshots.map((screenshot, index) => (
                    <Grid
                      item
                      xs={12}
                      sm={6}
                      key={`${screenshot.file.name}-${index}`}
                    >
                      <Box
                        sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                      >
                        <Typography
                          variant='caption'
                          color='text.secondary'
                          sx={{
                            minWidth: 0,
                            flex: 1,
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {screenshot.file.name}
                        </Typography>
                        <IconButton
                          size='small'
                          aria-label={`Remove ${screenshot.file.name}`}
                          onClick={() =>
                            setPendingScreenshots((pending) =>
                              pending.filter((item) => item !== screenshot)
                            )
                          }
                        >
                          <DeleteIcon fontSize='small' />
                        </IconButton>
                      </Box>
                      <TextField
                        label='Chart caption'
                        fullWidth
                        size='small'
                        value={screenshot.caption}
                        onChange={(event) =>
                          setPendingScreenshots((pending) =>
                            pending.map((item) =>
                              item === screenshot
                                ? { ...item, caption: event.target.value }
                                : item
                            )
                          )
                        }
                      />
                    </Grid>
                  ))}
                </Grid>
              )}
              {!!editingEntry?.screenshots?.length && (
                <Grid container spacing={1.5} sx={{ mt: 1 }}>
                  {editingEntry.screenshots.map((screenshot) => (
                    <Grid item xs={12} sm={6} md={4} key={screenshot._id}>
                      <Box
                        sx={{
                          overflow: 'hidden',
                          border: 1,
                          borderColor: 'divider',
                          borderRadius: 1,
                        }}
                      >
                        <Box
                          component='img'
                          src={screenshot.url}
                          alt={screenshot.caption || 'Chart screenshot'}
                          sx={{
                            width: '100%',
                            aspectRatio: '16 / 10',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                        />
                        <Box sx={{ p: 1, display: 'flex', gap: 1 }}>
                          <TextField
                            label='Chart caption'
                            fullWidth
                            size='small'
                            defaultValue={screenshot.caption}
                            onBlur={(event) =>
                              updateScreenshotCaption(
                                editingEntry._id,
                                screenshot._id,
                                event.target.value
                              )
                            }
                          />
                          <IconButton
                            size='small'
                            aria-label='Delete screenshot'
                            onClick={() =>
                              removeScreenshot(editingEntry._id, screenshot._id)
                            }
                          >
                            <DeleteIcon fontSize='small' />
                          </IconButton>
                        </Box>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              )}
            </Box>
          )}
          {form.type === 'pre-market' && (
            <RootOnly>
              <PreparationEditor
                value={form.preparation}
                onChange={(preparation) =>
                  setForm((f) => ({ ...f, preparation }))
                }
              />
            </RootOnly>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button variant='contained' onClick={handleSave} disabled={saving}>
            {saving ? (
              <CircularProgress size={18} />
            ) : editingEntry ? (
              'Save changes'
            ) : (
              'Create entry'
            )}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmationDialog
        open={!!deleteTarget}
        title='Delete entry?'
        description='This permanently deletes this journal entry. This cannot be undone.'
        confirmLabel='Delete entry'
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </Box>
  );
}
