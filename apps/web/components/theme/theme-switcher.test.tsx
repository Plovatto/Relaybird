import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import { mockPrefersDark } from '@/test-utils/match-media';
import { ThemeProvider } from './theme-provider';
import { ThemeSwitcher } from './theme-switcher';

function renderSwitcher(onSelect?: (theme: string) => void) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <ThemeProvider>
        <ThemeSwitcher onSelect={onSelect} />
      </ThemeProvider>
    </NextIntlClientProvider>,
  );
}

describe('ThemeSwitcher', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
    document.documentElement.removeAttribute('style');
    mockPrefersDark(false);
  });

  it('RF-UI-05 switcher changes the theme', () => {
    renderSwitcher();

    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));

    expect(document.documentElement).toHaveClass('dark');
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
    expect(localStorage.getItem('theme')).toBe('dark');

    fireEvent.click(screen.getByRole('radio', { name: 'Light' }));

    expect(document.documentElement).not.toHaveClass('dark');
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
    expect(localStorage.getItem('theme')).toBe('light');
  });

  it('RF-UI-05 switcher reports the chosen theme', () => {
    const onSelect = vi.fn();
    renderSwitcher(onSelect);

    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));

    expect(onSelect).toHaveBeenCalledWith('dark');
  });

  it('RF-UI-05 system theme follows prefers-color-scheme', () => {
    mockPrefersDark(true);
    renderSwitcher();

    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
    expect(document.documentElement).toHaveClass('dark');
  });

  it('RF-UI-05 system theme stays light when the system prefers light', () => {
    renderSwitcher();

    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
    expect(document.documentElement).not.toHaveClass('dark');
    expect(document.documentElement).toHaveClass('light');
  });
});
