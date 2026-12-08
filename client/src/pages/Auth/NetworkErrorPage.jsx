import { useNavigate } from 'react-router-dom';

import Button from '@mui/material/Button';
import AuthLayout from '@/components/auth/AuthLayout';

export default function NetworkErrorPage() {
  const nav = useNavigate();
  return (
    <AuthLayout
      title='Connection unavailable'
      subtitle='Tortoise Scroll could not verify your session.'
    >
      <Button onClick={() => nav('/')} variant='contained'>
        Try again
      </Button>
    </AuthLayout>
  );
}
