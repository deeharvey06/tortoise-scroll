import { useLocation } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import MenuIcon from '@mui/icons-material/Menu';
import useApiHealth from '@/hooks/useApiHealth';
import useAuthStore from '@/store/useAuthStore';
import GlobalFilterBar from '@/components/GlobalFilterBar';
import ThemeModeSelector from '@/components/ThemeModeSelector';
import StatusBadge from '@/components/ui/StatusBadge';
import { getRouteTitle } from '@/layout/navigation';
import { showsWorkspaceFilters } from '@/layout/navigation';
import CurrentUserMenu from '@/components/auth/CurrentUserMenu';
import GlobalSearch from '@/components/GlobalSearch';
import PrivacyModeToggle from '@/components/PrivacyModeToggle';
import { useTranslation } from 'react-i18next';

const titleKeys = {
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

export default function Topbar({ mobile = false, onOpenNavigation }) {
  const { status, label: statusLabel } = useApiHealth();
  const user = useAuthStore((state) => state.user);
  const { pathname } = useLocation();
  const showWorkspaceFilters = showsWorkspaceFilters(pathname);
  const { t } = useTranslation();
  const routeTitle = getRouteTitle(pathname);

  return (
    <Box
      component='header'
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 'appBar',
        bgcolor: 'background.default',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box
        sx={{
          minHeight: 52,
          px: { xs: 3, sm: 5, lg: 6 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: { xs: 1, sm: 3 },
        }}
      >
        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}
        >
          {mobile && (
            <IconButton
              edge='start'
              size='small'
              aria-label='Open navigation'
              onClick={onOpenNavigation}
            >
              <MenuIcon fontSize='small' />
            </IconButton>
          )}
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant='caption'
              color='text.disabled'
              sx={{ display: { xs: 'none', sm: 'block' }, lineHeight: 1.1 }}
            >
              Workspace
            </Typography>
            <Typography
              variant='body2'
              sx={{
                fontWeight: 650,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {t(titleKeys[routeTitle] || routeTitle, {
                defaultValue: routeTitle,
              })}
            </Typography>
          </Box>
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 1, sm: 2 },
            flexShrink: 0,
          }}
        >
          <Tooltip title={statusLabel}>
            <span>
              <StatusBadge
                label={mobile ? '' : statusLabel}
                tone={
                  status === 'online'
                    ? 'positive'
                    : status === 'offline'
                      ? 'negative'
                      : 'neutral'
                }
                sx={{
                  minWidth: mobile ? 24 : undefined,
                  '& .MuiChip-label': { display: mobile ? 'none' : 'block' },
                  '&::before': {
                    content: '""',
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    bgcolor: 'currentColor',
                    ml: mobile ? 0 : 2,
                  },
                }}
              />
            </span>
          </Tooltip>
          <GlobalSearch />
          <PrivacyModeToggle compact={mobile} />
          <ThemeModeSelector />
          {!mobile && (
            <Typography variant='caption' color='text.secondary'>
              {user?.displayName || 'Guest'}
            </Typography>
          )}
          {user && <CurrentUserMenu />}
        </Box>
      </Box>
      {showWorkspaceFilters && (
        <Box
          component='nav'
          aria-label='Workspace filters'
          sx={{
            px: { xs: 3, sm: 5, lg: 6 },
            py: 2,
            borderTop: '1px solid',
            borderColor: 'var(--ts-border-subtle)',
            overflow: 'hidden',
          }}
        >
          <GlobalFilterBar compact={mobile} />
        </Box>
      )}
    </Box>
  );
}
