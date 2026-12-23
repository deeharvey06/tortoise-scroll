import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Grid,
  MenuItem,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/SaveOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

import PageHeader from '@/components/PageHeader';
import RefreshStatus from '@/components/ui/RefreshStatus';
import {
  ErrorState,
  LoadingState,
  MetricCard,
  Panel,
  SectionHeader,
} from '@/components/ui';
import * as dailyProcessApi from '@/services/dailyProcessService';
import * as riskApi from '@/services/riskService';
import { useFilterStore } from '@/store/useFilterStore';
import { journalEntryPath } from '@/config/routes';

const emptyRecord = (date) => ({
  date,
  premarket: {
    fitToTrade: false,
    fitToTradeReason: '',
    timeframeReview: false,
    patternsReviewed: false,
    newsReviewed: false,
    marketContext: '',
    alwaysIn: '',
    pullbackDepth: '',
    keyLevels: '',
    bias: '',
    invalidation: '',
  },
  rulesOfEngagement: {
    allowedSetups: '',
    entryTrigger: '',
    stopAndManagement: '',
    noTradeConditions: '',
  },
  riskControls: {
    riskConfirmed: false,
    dailyLimitConfirmed: false,
    tradeCountConfirmed: false,
    sessionEndConfirmed: false,
    readyToTrade: false,
  },
  postmarket: {
    marketRead: '',
    whatWentRight: '',
    whatWentWrong: '',
    oneImprovement: '',
  },
  completion: {
    premarket: false,
    rulesOfEngagement: false,
    riskControls: false,
    postmarket: false,
    complete: false,
  },
});

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function mergeRecord(record, date) {
  const base = emptyRecord(date);
  return {
    ...record,
    date,
    premarket: { ...base.premarket, ...(record?.premarket || {}) },
    rulesOfEngagement: {
      ...base.rulesOfEngagement,
      ...(record?.rulesOfEngagement || {}),
    },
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
  const [stage, setStage] = useState('prepare');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    dailyProcessApi
      .fetchDailyProcess(date)
      .then((data) => active && setRecord(mergeRecord(data, date)))
      .catch(
        (requestError) =>
          active &&
          setError(
            requestError.response?.data?.error?.message || requestError.message
          )
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [date]);

  useEffect(() => {
    let active = true;
    riskApi
      .fetchRiskDashboard(accountId || undefined)
      .then((data) => active && setRiskDashboard(data))
      .catch(() => active && setRiskDashboard(null));
    return () => {
      active = false;
    };
  }, [accountId]);

  const prepared = useMemo(
    () =>
      record.premarket.fitToTrade &&
      record.premarket.timeframeReview &&
      record.premarket.patternsReviewed &&
      record.premarket.newsReviewed,
    [record]
  );

  const ready = useMemo(
    () =>
      record.riskControls.riskConfirmed &&
      record.riskControls.dailyLimitConfirmed &&
      record.riskControls.tradeCountConfirmed &&
      record.riskControls.sessionEndConfirmed &&
      record.riskControls.readyToTrade &&
      Object.values(record.rulesOfEngagement).every((value) =>
        Boolean(value.trim())
      ),
    [record]
  );

  const reviewed = useMemo(
    () =>
      Boolean(record.postmarket.marketRead.trim()) &&
      Boolean(record.postmarket.whatWentRight.trim()) &&
      Boolean(record.postmarket.whatWentWrong.trim()) &&
      Boolean(record.postmarket.oneImprovement.trim()),
    [record]
  );

  const update = (section, field, value) =>
    setRecord((current) => ({
      ...current,
      [section]: { ...current[section], [field]: value },
    }));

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
      setError(
        requestError.response?.data?.error?.message || requestError.message
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return <LoadingState label='Loading daily process…' skeletonRows={6} />;
  if (error && !record) return <ErrorState message={error} />;

  return (
    <Box>
      <RefreshStatus refreshing={saving} />
      <PageHeader
        eyebrow='Daily process'
        title='Daily trading readiness'
        description='Prepare your plan, confirm readiness and risk, then close the day with a specific review.'
      />
      {error && (
        <Alert severity='error' sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {toast && (
        <Alert
          severity='success'
          sx={{ mb: 2 }}
          action={
            record.journalEntryId ? (
              <Button
                color='inherit'
                size='small'
                endIcon={<OpenInNewIcon />}
                href={journalEntryPath(record.journalEntryId)}
              >
                Open in The Scroll
              </Button>
            ) : undefined
          }
        >
          {toast}
        </Alert>
      )}

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          flexWrap: 'wrap',
          mb: 3,
        }}
      >
        <TextField
          type='date'
          label='Process date'
          value={date}
          onChange={(event) => setDate(event.target.value)}
          InputLabelProps={{ shrink: true }}
          size='small'
        />
        <Button
          variant='contained'
          startIcon={<SaveIcon />}
          onClick={save}
          disabled={saving}
        >
          Save daily process
        </Button>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <MetricCard
            label='Prepare'
            value={prepared ? 'Ready' : 'In progress'}
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <MetricCard label='Ready' value={ready ? 'Ready' : 'In progress'} />
        </Grid>
        <Grid item xs={12} md={4}>
          <MetricCard
            label='Review'
            value={reviewed ? 'Complete' : 'Pending'}
          />
        </Grid>
      </Grid>

      <Tabs
        value={stage}
        onChange={(_event, value) => setStage(value)}
        variant='scrollable'
        scrollButtons='auto'
        sx={{ mb: 3 }}
        aria-label='Daily trading readiness stages'
      >
        <Tab value='prepare' label='1. Prepare' />
        <Tab value='ready' label='2. Ready' />
        <Tab value='review' label='3. Review' />
      </Tabs>

      {stage === 'prepare' && (
        <Panel>
          <SectionHeader
            eyebrow='Premarket'
            title='Prepare before the market moves'
            description='Define context and decide whether you are physically and mentally fit to trade.'
          />
          <Alert
            severity={record.premarket.fitToTrade ? 'success' : 'warning'}
            sx={{ mt: 2 }}
          >
            {record.premarket.fitToTrade
              ? 'You confirmed that you are fit to trade today.'
              : 'If you are sick, rushed, or distracted by work, sit out and journal instead.'}
          </Alert>
          <FormGroup row sx={{ mt: 2, gap: { xs: 0, sm: 2 } }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={record.premarket.fitToTrade}
                  onChange={(event) =>
                    update('premarket', 'fitToTrade', event.target.checked)
                  }
                />
              }
              label='Confirm you are fit to trade today'
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={record.premarket.timeframeReview}
                  onChange={(event) =>
                    update('premarket', 'timeframeReview', event.target.checked)
                  }
                />
              }
              label='Timeframes reviewed'
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={record.premarket.patternsReviewed}
                  onChange={(event) =>
                    update(
                      'premarket',
                      'patternsReviewed',
                      event.target.checked
                    )
                  }
                />
              }
              label='Patterns reviewed'
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={record.premarket.newsReviewed}
                  onChange={(event) =>
                    update('premarket', 'newsReviewed', event.target.checked)
                  }
                />
              }
              label='News reviewed'
            />
          </FormGroup>
          {!record.premarket.fitToTrade && (
            <TextField
              fullWidth
              label='Fit-to-trade note'
              value={record.premarket.fitToTradeReason}
              onChange={(event) =>
                update('premarket', 'fitToTradeReason', event.target.value)
              }
              placeholder='Reason for sitting out or what needs to change'
              sx={{ mt: 2 }}
            />
          )}
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                multiline
                minRows={3}
                label='Market context'
                value={record.premarket.marketContext}
                onChange={(event) =>
                  update('premarket', 'marketContext', event.target.value)
                }
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                multiline
                minRows={3}
                label='Key levels'
                value={record.premarket.keyLevels}
                onChange={(event) =>
                  update('premarket', 'keyLevels', event.target.value)
                }
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label='Always-in direction'
                value={record.premarket.alwaysIn}
                onChange={(event) =>
                  update('premarket', 'alwaysIn', event.target.value)
                }
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label='Pullback depth / structure'
                value={record.premarket.pullbackDepth}
                onChange={(event) =>
                  update('premarket', 'pullbackDepth', event.target.value)
                }
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                select
                label='Bias'
                value={record.premarket.bias}
                onChange={(event) =>
                  update('premarket', 'bias', event.target.value)
                }
              >
                <MenuItem value=''>Unclear / not set</MenuItem>
                <MenuItem value='bullish'>Bullish</MenuItem>
                <MenuItem value='bearish'>Bearish</MenuItem>
                <MenuItem value='unclear'>Unclear</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label='Invalidation condition'
                value={record.premarket.invalidation}
                onChange={(event) =>
                  update('premarket', 'invalidation', event.target.value)
                }
              />
            </Grid>
          </Grid>
        </Panel>
      )}

      {stage === 'ready' && (
        <Grid container spacing={2}>
          <Grid item xs={12} md={7}>
            <Panel sx={{ height: '100%' }}>
              <SectionHeader
                eyebrow='Behavior'
                title='IF/THEN rules'
                description='Review a response for hesitation, loss, and execution pressure.'
              />
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    label='IF hesitation or a missed entry, THEN'
                    value={record.rulesOfEngagement.allowedSetups}
                    onChange={(event) =>
                      update(
                        'rulesOfEngagement',
                        'allowedSetups',
                        event.target.value
                      )
                    }
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    label='IF the entry trigger arrives, THEN'
                    value={record.rulesOfEngagement.entryTrigger}
                    onChange={(event) =>
                      update(
                        'rulesOfEngagement',
                        'entryTrigger',
                        event.target.value
                      )
                    }
                  />
                </Grid>
              </Grid>
              <SectionHeader
                eyebrow='Declarative rules'
                title='Trading rules'
                description='Keep important principles short and reviewable.'
                sx={{ mt: 3 }}
              />
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    label='Stop and management rule'
                    value={record.rulesOfEngagement.stopAndManagement}
                    onChange={(event) =>
                      update(
                        'rulesOfEngagement',
                        'stopAndManagement',
                        event.target.value
                      )
                    }
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    label='No-trade rule'
                    value={record.rulesOfEngagement.noTradeConditions}
                    onChange={(event) =>
                      update(
                        'rulesOfEngagement',
                        'noTradeConditions',
                        event.target.value
                      )
                    }
                  />
                </Grid>
              </Grid>
            </Panel>
          </Grid>
          <Grid item xs={12} md={5}>
            <Panel sx={{ mb: 2 }}>
              <SectionHeader
                eyebrow='Risk authority'
                title='Risk limit policy'
                description='Current account or global limits.'
              />
              {riskDashboard?.settings ? (
                <Grid container spacing={2} sx={{ mt: 1 }}>
                  <Grid item xs={6}>
                    <MetricCard
                      label='Daily loss'
                      value={
                        riskDashboard.settings.maxDailyLoss == null
                          ? 'Not set'
                          : `$${Number(riskDashboard.settings.maxDailyLoss).toFixed(2)}`
                      }
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <MetricCard
                      label='Risk / trade'
                      value={
                        riskDashboard.settings.maxRiskPerTrade == null
                          ? 'Not set'
                          : `$${Number(riskDashboard.settings.maxRiskPerTrade).toFixed(2)}`
                      }
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <MetricCard
                      label='Trades / day'
                      value={
                        riskDashboard.settings.maxTradesPerDay == null
                          ? 'Not set'
                          : String(riskDashboard.settings.maxTradesPerDay)
                      }
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <MetricCard
                      label='Loss streak'
                      value={
                        riskDashboard.settings.maxConsecutiveLosses == null
                          ? 'Not set'
                          : String(riskDashboard.settings.maxConsecutiveLosses)
                      }
                    />
                  </Grid>
                </Grid>
              ) : (
                <Typography
                  variant='body2'
                  color='text.secondary'
                  sx={{ mt: 2 }}
                >
                  No risk policy is configured.
                </Typography>
              )}
              <Button size='small' href='/risk' sx={{ mt: 2 }}>
                Open Risk management
              </Button>
            </Panel>
            <Panel>
              <SectionHeader title='Readiness acknowledgments' />
              <FormGroup sx={{ mt: 2 }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={record.riskControls.riskConfirmed}
                      onChange={(event) =>
                        update(
                          'riskControls',
                          'riskConfirmed',
                          event.target.checked
                        )
                      }
                    />
                  }
                  label='Per-trade risk is known and acceptable'
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={record.riskControls.dailyLimitConfirmed}
                      onChange={(event) =>
                        update(
                          'riskControls',
                          'dailyLimitConfirmed',
                          event.target.checked
                        )
                      }
                    />
                  }
                  label='Daily loss limit is known'
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={record.riskControls.tradeCountConfirmed}
                      onChange={(event) =>
                        update(
                          'riskControls',
                          'tradeCountConfirmed',
                          event.target.checked
                        )
                      }
                    />
                  }
                  label='Maximum trade count is known'
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={record.riskControls.sessionEndConfirmed}
                      onChange={(event) =>
                        update(
                          'riskControls',
                          'sessionEndConfirmed',
                          event.target.checked
                        )
                      }
                    />
                  }
                  label='Session end and stop conditions are known'
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={record.riskControls.readyToTrade}
                      onChange={(event) =>
                        update(
                          'riskControls',
                          'readyToTrade',
                          event.target.checked
                        )
                      }
                    />
                  }
                  label='I am ready to trade this plan'
                />
              </FormGroup>
            </Panel>
          </Grid>
        </Grid>
      )}

      {stage === 'review' && (
        <Panel>
          <SectionHeader
            title='Post-market review'
            description='Capture observations while they are fresh and make the next improvement specific.'
          />
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                minRows={3}
                label='Market read'
                value={record.postmarket.marketRead}
                onChange={(event) =>
                  update('postmarket', 'marketRead', event.target.value)
                }
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                multiline
                minRows={5}
                label='What went right'
                value={record.postmarket.whatWentRight}
                onChange={(event) =>
                  update('postmarket', 'whatWentRight', event.target.value)
                }
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                multiline
                minRows={5}
                label='What went wrong'
                value={record.postmarket.whatWentWrong}
                onChange={(event) =>
                  update('postmarket', 'whatWentWrong', event.target.value)
                }
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                multiline
                minRows={5}
                label='One improvement for next session'
                value={record.postmarket.oneImprovement}
                onChange={(event) =>
                  update('postmarket', 'oneImprovement', event.target.value)
                }
              />
            </Grid>
          </Grid>
        </Panel>
      )}
    </Box>
  );
}
