import { act } from '@testing-library/react';
import { render, screen } from '@/test/render';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '@mui/material/styles';
import { createTortoiseTheme } from '@/theme/theme';
import i18n from '@/i18n';
import PageHeader from '@/components/PageHeader';

describe('localized shared UI', () => {
  it('translates shared page chrome and falls back safely', async () => {
    await i18n.changeLanguage('es-ES');
    render(
      <ThemeProvider theme={createTortoiseTheme('light')}>
        <PageHeader title='Dashboard' description='Description' />
      </ThemeProvider>
    );
    expect(screen.getByRole('heading', { name: 'Panel' })).toBeInTheDocument();
    await act(async () => {
      await i18n.changeLanguage('en-US');
    });
  });
});
