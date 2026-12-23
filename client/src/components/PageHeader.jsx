import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';

const pageKeys = {
  Dashboard: 'pages.dashboard',
  'Accounts & Instruments': 'pages.accounts',
  Calendar: 'pages.calendar',
  'The Scroll': 'pages.journal',
  'Development Plan': 'pages.developmentPlan',
  'Daily Process': 'pages.dailyProcess',
  Strategies: 'pages.strategies',
  Playbooks: 'pages.playbooks',
  Reports: 'pages.reports',
  Analytics: 'pages.analytics',
  Replay: 'pages.replay',
  Backtesting: 'pages.backtesting',
  'Setup Lab': 'pages.setupLab',
  'Evaluation Readiness': 'pages.evaluationReadiness',
  Risk: 'pages.risk',
  'Tortoise AI': 'pages.aiPartner',
  Import: 'pages.import',
  Settings: 'pages.settings',
  'Account & Security': 'pages.security',
  Administration: 'pages.administration',
  'Trade Detail': 'pages.tradeDetail',
  Trades: 'pages.trades',
};

export default function PageHeader({ title, description, actions, eyebrow }) {
  const { t } = useTranslation();
  return (
    <Box
      component='header'
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'stretch', sm: 'flex-start' },
        justifyContent: 'space-between',
        gap: { xs: 3, sm: 4 },
        mb: { xs: 4, md: 6 },
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        {eyebrow && (
          <Typography
            variant='caption'
            color='primary.main'
            sx={{
              display: 'block',
              mb: 1,
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            {eyebrow}
          </Typography>
        )}
        <Typography component='h1' variant='h4'>
          {t(pageKeys[title] || title, { defaultValue: title })}
        </Typography>
        {description && (
          <Typography color='text.secondary' sx={{ mt: 1, maxWidth: 720 }}>
            {description}
          </Typography>
        )}
      </Box>
      {actions && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            flexWrap: 'wrap',
            flexShrink: 0,
          }}
        >
          {actions}
        </Box>
      )}
    </Box>
  );
}
