import { fireEvent, screen, waitFor } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import { apiData } from '@/test-utils/api-result';
import { mockPrefersDark } from '@/test-utils/match-media';
import { buildMe } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { ProfileThemeSync } from './profile-theme-sync';
import { ThemeProvider } from './theme-provider';
import { ThemeSwitcher } from './theme-switcher';

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn() } }));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;

describe('ProfileThemeSync', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
    mockPrefersDark(false);
    get.mockReset();
  });

  it('RF-UI-05 theme from the profile is applied after /api/me loads', async () => {
    const me = buildMe();
    get.mockResolvedValue(apiData({ ...me, user: { ...me.user, theme: 'dark' } }));

    renderInSession(
      <ThemeProvider>
        <ProfileThemeSync />
        <ThemeSwitcher />
      </ThemeProvider>,
    );

    await waitFor(() => expect(document.documentElement).toHaveClass('dark'));
    expect(await screen.findByRole('radio', { name: 'Dark' })).toBeChecked();
    expect(localStorage.getItem('theme')).toBe('dark');
  });

  it('RF-UI-05 a theme chosen in the switcher is kept while the profile still has the old one', async () => {
    const me = buildMe();
    get.mockResolvedValue(apiData({ ...me, user: { ...me.user, theme: 'light' } }));

    renderInSession(
      <ThemeProvider>
        <ProfileThemeSync />
        <ThemeSwitcher />
      </ThemeProvider>,
    );

    fireEvent.click(await screen.findByRole('radio', { name: 'Dark' }));

    await waitFor(() => expect(document.documentElement).toHaveClass('dark'));
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
    expect(localStorage.getItem('theme')).toBe('dark');
  });
});
