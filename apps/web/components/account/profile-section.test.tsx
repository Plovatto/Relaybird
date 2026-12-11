import { fireEvent, screen, waitFor } from '@testing-library/react';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { apiClient } from '@/lib/api/client';
import { apiData } from '@/test-utils/api-result';
import { mockPrefersDark } from '@/test-utils/match-media';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { ProfileSection } from './profile-section';

const replace = vi.fn();

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return { ...navigationMock, useRouter: () => ({ push: vi.fn(), replace }) };
});

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn(), PATCH: vi.fn() } }));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const patch = vi.mocked(apiClient.PATCH) as unknown as ReturnType<typeof vi.fn>;

function profile(overrides: Record<string, string> = {}) {
  return { user: { ...buildMe().user, ...overrides } };
}

function renderSection() {
  return renderInSession(
    <ThemeProvider>
      <ProfileSection />
    </ThemeProvider>,
  );
}

describe('ProfileSection', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
    mockPrefersDark(false);
    get.mockReset();
    patch.mockReset();
    replace.mockReset();
    get.mockResolvedValue(apiData(buildMe()));
  });

  it('RF-AUTH-09 profile form is pre-filled from the session', async () => {
    renderSection();

    expect(await screen.findByLabelText('Name')).toHaveValue('Ana Souza');
    expect(screen.getByLabelText('Email')).toHaveValue('ana@example.com');
    expect(screen.getByLabelText('Language')).toHaveValue('en');
  });

  it('RF-AUTH-09 saving the name sends it and shows the confirmation', async () => {
    patch.mockResolvedValue(apiData(profile({ name: 'Ana Maria' })));
    renderSection();
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'Ana Maria' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Changes saved.');
    expect(patch).toHaveBeenCalledWith('/api/me', { body: { name: 'Ana Maria', locale: 'en' } });
    expect(replace).not.toHaveBeenCalled();
  });

  it('RF-AUTH-09 saving updates the session cache', async () => {
    patch.mockResolvedValue(apiData(profile({ name: 'Ana Maria' })));
    renderSection();
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'Ana Maria' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveValue('Ana Maria'));
    await screen.findByRole('status');
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('RF-AUTH-09 changing the language navigates to the same path in the new locale', async () => {
    patch.mockResolvedValue(apiData(profile({ locale: 'pt' })));
    renderSection();
    fireEvent.change(await screen.findByLabelText('Language'), { target: { value: 'pt' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/', { locale: 'pt' }));
    expect(patch).toHaveBeenCalledWith('/api/me', { body: { name: 'Ana Souza', locale: 'pt' } });
  });

  it('RF-AUTH-09 a name that is too short is blocked client-side', async () => {
    renderSection();
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'A' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Use at least 2 characters.')).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();
  });

  it('RF-UI-05 choosing dark in the profile applies and saves it', async () => {
    patch.mockResolvedValue(apiData(profile({ theme: 'dark' })));
    renderSection();

    fireEvent.click(await screen.findByRole('radio', { name: 'Dark' }));

    expect(document.documentElement).toHaveClass('dark');
    await waitFor(() => expect(patch).toHaveBeenCalledWith('/api/me', { body: { theme: 'dark' } }));
  });

  it('RF-UI-06 the name is read-only for the demo user and only the language is sent', async () => {
    get.mockResolvedValue(apiData(buildMe([buildMembership('agent')], true)));
    patch.mockResolvedValue(apiData(profile()));
    renderSection();

    const name = await screen.findByLabelText('Name');
    expect(name).toHaveAttribute('readonly');
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(patch).toHaveBeenCalledWith('/api/me', { body: { locale: 'en' } }),
    );
  });
});
