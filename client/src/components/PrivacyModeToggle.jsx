import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import usePrivacyStore from '@/store/usePrivacyStore';

export default function PrivacyModeToggle({ compact = false }) {
  const privacyMode = usePrivacyStore((state) => state.privacyMode);
  const togglePrivacyMode = usePrivacyStore((state) => state.togglePrivacyMode);
  const label = privacyMode ? 'Turn privacy mode off' : 'Turn privacy mode on';

  return (
    <>
      <Tooltip title={label}>
        <IconButton
          size='small'
          aria-label={label}
          aria-pressed={privacyMode}
          onClick={togglePrivacyMode}
          color={privacyMode ? 'primary' : 'default'}
        >
          {privacyMode ? (
            <VisibilityOffOutlinedIcon />
          ) : (
            <VisibilityOutlinedIcon />
          )}
        </IconButton>
      </Tooltip>
      {privacyMode && !compact && (
        <Typography variant='caption' color='primary.main' sx={{ ml: -1 }}>
          Privacy mode on
        </Typography>
      )}
    </>
  );
}
