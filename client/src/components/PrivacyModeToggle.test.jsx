import { fireEvent, render, screen } from '@/test/render';
import { beforeEach, expect, it } from 'vitest';
import PrivacyModeToggle from '@/components/PrivacyModeToggle';
import usePrivacyStore from '@/store/usePrivacyStore';

beforeEach(() => {
  usePrivacyStore.setState({ privacyMode: false });
});

it('toggles privacy mode with an accessible pressed state', () => {
  render(<PrivacyModeToggle />);

  const toggle = screen.getByRole('button', { name: 'Turn privacy mode on' });
  expect(toggle).toHaveAttribute('aria-pressed', 'false');

  fireEvent.click(toggle);

  expect(
    screen.getByRole('button', { name: 'Turn privacy mode off' })
  ).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('Privacy mode on')).toBeVisible();
});
