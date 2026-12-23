import Typography from '@mui/material/Typography';
import usePrivacyStore from '@/store/usePrivacyStore';

export default function SensitiveValue({
  children,
  component = 'span',
  ...props
}) {
  const privacyMode = usePrivacyStore((state) => state.privacyMode);

  return (
    <Typography
      component={component}
      aria-label={privacyMode ? 'Sensitive value hidden' : undefined}
      {...props}
    >
      {privacyMode ? '••••••' : children}
    </Typography>
  );
}
