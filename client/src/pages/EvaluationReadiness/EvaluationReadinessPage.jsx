import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';

import PageHeader from '@/components/PageHeader';
import KpiCard from '@/components/KpiCard';
import {
  ErrorState,
  LoadingState,
  Panel,
  SectionHeader,
  StatusBadge,
} from '@/components/ui';
import { useFilterParams, useFilterStore } from '@/store/useFilterStore';
import {
  fetchEvaluationReadiness,
  saveEvaluationProfile,
} from '@/services/evaluationReadinessService';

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
    return storage
      ? JSON.parse(
          storage.getItem(`evaluation-readiness:${accountId || 'global'}`) ||
            '{}'
        )
      : {};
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
  const [profileId, setProfileId] = useState('');
  const [profileName, setProfileName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setChecklist(readChecklist(accountId));
  }, [accountId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchEvaluationReadiness(accountId || undefined)
      .then((result) => active && setData(result))
      .catch(
        (err) =>
          active && setError(err.response?.data?.error?.message || err.message)
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [accountId, paramsKey]);

  useEffect(() => {
    const activeProfile = data?.activeProfile;
    setProfileId(activeProfile?._id || '');
    setChecklist(activeProfile?.checklist || readChecklist(accountId));
  }, [data, accountId]);

  const completion = useMemo(
    () => CHECKLIST.filter(([key]) => checklist[key]).length,
    [checklist]
  );
  const summary = data?.performance?.summary || {};
  const current = data?.risk?.current || {};
  const settings = data?.risk?.settings || {};
  const violations = data?.behavior?.ruleViolations || {};
  const sampleSize = summary.closedTrades ?? data?.behavior?.sampleSize ?? 0;
  const profile =
    data?.profiles?.find((item) => item._id === profileId) ||
    data?.activeProfile;
  const consistencyReady = sampleSize >= 30;
  const complianceReady =
    violations.violationRate == null || violations.violationRate <= 10;
  const drawdownLimit = profile?.wrapperRules?.maxOverallDrawdown;
  const drawdownReady =
    drawdownLimit == null ||
    Math.abs(summary.maxDrawdown ?? current.maxDrawdown ?? 0) <=
      Math.abs(drawdownLimit);
  const policyConfigured = Object.values(settings).some(
    (value) => value !== null && value !== undefined
  );
  const readiness =
    completion === CHECKLIST.length &&
    consistencyReady &&
    complianceReady &&
    drawdownReady
      ? 'Ready for review'
      : 'Needs attention';

  const toggle = (key) => {
    const next = { ...checklist, [key]: !checklist[key] };
    setChecklist(next);
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    storage?.setItem(
      `evaluation-readiness:${accountId || 'global'}`,
      JSON.stringify(next)
    );
    if (profile)
      Promise.resolve(
        saveEvaluationProfile({
          id: profile._id,
          accountId: profile.accountId,
          name: profile.name,
          active: profile.active,
          policy: profile.policy,
          wrapperRules: profile.wrapperRules,
          checklist: next,
        })
      ).catch(() => {});
  };

  const selectProfile = (event) => {
    const next = data?.profiles?.find(
      (item) => item._id === event.target.value
    );
    setProfileId(event.target.value);
    setChecklist(next?.checklist || {});
  };

  const createProfile = async () => {
    const name = profileName.trim();
    if (!name) return;
    const created = await saveEvaluationProfile({
      accountId: accountId || null,
      name,
      policy: {},
      wrapperRules: {},
      checklist: {},
    });
    setProfileName('');
    setData((currentData) => ({
      ...currentData,
      profiles: [...(currentData?.profiles || []), created],
      activeProfile: created,
    }));
  };

  if (loading)
    return (
      <LoadingState label='Building evaluation readiness…' skeletonRows={6} />
    );
  if (error) return <ErrorState message={error} />;

  return (
    <Box>
      <PageHeader
        eyebrow='Evaluation preparation'
        title='Evaluation readiness'
        description='Bring risk policy, account rules, consistency, and compliance into one reviewable decision.'
        actions={
          <StatusBadge
            label={readiness}
            tone={readiness === 'Ready for review' ? 'positive' : 'warning'}
          />
        }
      />

      <Grid container spacing={1.5} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}>
          <KpiCard
            label='Checklist'
            value={`${completion} / ${CHECKLIST.length}`}
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <KpiCard label='Sample size' value={sampleSize} />
        </Grid>
        <Grid item xs={6} sm={3}>
          <KpiCard
            label='Max drawdown'
            value={summary.maxDrawdown ?? current.maxDrawdown ?? null}
            suffix='$'
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <KpiCard label='Rule violations' value={violations.violations ?? 0} />
        </Grid>
      </Grid>

      {!consistencyReady && (
        <Alert severity='warning' sx={{ mb: 2 }}>
          Consistency is provisional: collect at least 30 closed trades before
          relying on this evaluation decision.
        </Alert>
      )}
      {!drawdownReady && (
        <Alert severity='warning' sx={{ mb: 2 }}>
          Maximum drawdown is outside the active profile’s wrapper limit.
        </Alert>
      )}

      <Grid container spacing={2}>
        <Grid item xs={12} md={7}>
          <Panel>
            <SectionHeader
              eyebrow='Readiness gate'
              title='Pre-evaluation checklist'
              description='These confirmations are saved per account so preparation is explicit and repeatable.'
            />
            {CHECKLIST.map(([key, label]) => (
              <FormControlLabel
                key={key}
                sx={{ display: 'flex', mb: 1 }}
                control={
                  <Checkbox
                    checked={!!checklist[key]}
                    onChange={() => toggle(key)}
                  />
                }
                label={label}
              />
            ))}
          </Panel>
        </Grid>
        <Grid item xs={12} md={5}>
          <Panel sx={{ height: '100%' }}>
            <SectionHeader
              eyebrow='Policy snapshot'
              title='Account-wrapper rules'
              description='The active risk settings are the wrapper around every trade.'
            />
            {data?.profiles?.length > 0 && (
              <FormControl fullWidth size='small' sx={{ mb: 2 }}>
                <InputLabel id='evaluation-profile-label'>
                  Evaluation profile
                </InputLabel>
                <Select
                  labelId='evaluation-profile-label'
                  label='Evaluation profile'
                  value={profileId}
                  onChange={selectProfile}
                >
                  {data.profiles.map((item) => (
                    <MenuItem key={item._id} value={item._id}>
                      {item.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <TextField
                size='small'
                fullWidth
                label='New profile name'
                value={profileName}
                onChange={(event) => setProfileName(event.target.value)}
              />
              <Button
                variant='outlined'
                onClick={createProfile}
                disabled={!profileName.trim()}
              >
                Create
              </Button>
            </Box>
            <Typography variant='body2' sx={{ mb: 1 }}>
              Daily loss limit:{' '}
              <strong>
                {profile?.wrapperRules?.maxDailyLoss ??
                  settings.maxDailyLoss ??
                  'Not configured'}
              </strong>
            </Typography>
            <Typography variant='body2' sx={{ mb: 1 }}>
              Weekly loss limit:{' '}
              <strong>
                {profile?.wrapperRules?.maxWeeklyLoss ??
                  settings.maxWeeklyLoss ??
                  'Not configured'}
              </strong>
            </Typography>
            <Typography variant='body2' sx={{ mb: 1 }}>
              Max trades per day:{' '}
              <strong>
                {profile?.wrapperRules?.maxTradesPerDay ??
                  settings.maxTradesPerDay ??
                  'Not configured'}
              </strong>
            </Typography>
            <Typography variant='body2' sx={{ mb: 1 }}>
              Max risk per trade:{' '}
              <strong>
                {profile?.policy?.maxRiskPerTrade ??
                  settings.maxRiskPerTrade ??
                  'Not configured'}
              </strong>
            </Typography>
            {!policyConfigured && (
              <Alert severity='warning' sx={{ mt: 2 }}>
                Configure the account policy on the Risk page before evaluation.
              </Alert>
            )}
          </Panel>
        </Grid>
        <Grid item xs={12}>
          <Panel>
            <SectionHeader
              eyebrow='Evidence'
              title='Consistency and compliance'
              description='Use the current filtered report range as the evidence window.'
            />
            <Grid container spacing={1.5}>
              <Grid item xs={6} sm={3}>
                <KpiCard
                  label='Win rate'
                  value={summary.winRate ?? null}
                  suffix='%'
                />
              </Grid>
              <Grid item xs={6} sm={3}>
                <KpiCard
                  label='Expectancy'
                  value={summary.expectancy ?? null}
                  suffix='R'
                />
              </Grid>
              <Grid item xs={6} sm={3}>
                <KpiCard
                  label='Violation rate'
                  value={violations.violationRate ?? null}
                  suffix='%'
                />
              </Grid>
              <Grid item xs={6} sm={3}>
                <KpiCard
                  label='Consecutive losses'
                  value={current.consecutiveLosses ?? 0}
                />
              </Grid>
            </Grid>
            <Alert
              severity={complianceReady ? 'success' : 'warning'}
              sx={{ mt: 2 }}
            >
              {complianceReady
                ? 'Rule compliance is within the current readiness threshold.'
                : 'Rule violations exceed the current readiness threshold; review the affected trades.'}
            </Alert>
          </Panel>
        </Grid>
        <Grid item xs={12}>
          <Panel>
            <SectionHeader
              eyebrow='History'
              title='Rule compliance history'
              description='Daily compliance evidence from the filtered closed-trade set.'
            />
            {(data?.complianceHistory || []).length === 0 ? (
              <Typography variant='body2' color='text.secondary'>
                No compliance history is available for this account and date
                range.
              </Typography>
            ) : (
              <Table size='small' aria-label='Rule compliance history'>
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell align='right'>Closed trades</TableCell>
                    <TableCell align='right'>Violations</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.complianceHistory.slice(0, 20).map((row) => (
                    <TableRow key={row.date}>
                      <TableCell>{row.date}</TableCell>
                      <TableCell align='right'>{row.trades}</TableCell>
                      <TableCell align='right'>{row.violations}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Panel>
        </Grid>
      </Grid>
    </Box>
  );
}
