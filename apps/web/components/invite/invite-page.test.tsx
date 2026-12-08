import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { CURRENT_ORG_STORAGE_KEY } from '@/components/session/use-stored-org-id';
import { apiClient } from '@/lib/api/client';
import en from '@/messages/en.json';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { InvitePage } from './invite-page';

const push = vi.fn();

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return { ...navigationMock, useRouter: () => ({ push }) };
});

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn(), POST: vi.fn() } }));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;

const preview = {
  organizationName: 'Acme',
  role: 'agent',
  label: 'Carla',
  expiresAt: '2026-03-11T12:00:00.000Z',
};

const accepted = {
  organization: { id: 'org-9', name: 'Acme', slug: 'acme', timezone: 'UTC', defaultLocale: 'en' },
  role: 'agent',
  permissions: [],
};

function mockApi(options: { signedIn: boolean; invalid?: boolean }) {
  get.mockImplementation(async (path: string) => {
    if (path === '/api/me') {
      return options.signedIn
        ? apiData(buildMe([buildMembership('owner')]))
        : apiFailure(401, 'UNAUTHENTICATED');
    }
    return options.invalid ? apiFailure(410, 'INVITE_INVALID') : apiData(preview);
  });
}

function renderPage() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <InvitePage token="token-123" />
    </NextIntlClientProvider>,
  );
}

describe('InvitePage', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    push.mockReset();
    localStorage.clear();
  });

  it('RF-ORG-05 renders the organization, role and label from the preview', async () => {
    mockApi({ signedIn: false });
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Join Acme' })).toBeVisible();
    expect(screen.getByText('You have been invited as Agent.')).toBeVisible();
    expect(screen.getByText('Invitation for Carla')).toBeVisible();
  });

  it('RF-ORG-05 offers login and sign up carrying the invite path when signed out', async () => {
    mockApi({ signedIn: false });
    renderPage();

    const login = await screen.findByRole('link', { name: 'Sign in' });
    const signup = screen.getByRole('link', { name: 'Create account' });

    expect(login).toHaveAttribute('href', '/en/login?next=%2Finvite%2Ftoken-123');
    expect(signup).toHaveAttribute('href', '/en/signup?next=%2Finvite%2Ftoken-123');
    expect(screen.queryByRole('button', { name: 'Accept invitation' })).not.toBeInTheDocument();
  });

  it('RF-ORG-05 accepts, makes the new organization current and goes to the app', async () => {
    mockApi({ signedIn: true });
    post.mockResolvedValue(apiData(accepted));
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Accept invitation' }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/app'));
    expect(localStorage.getItem(CURRENT_ORG_STORAGE_KEY)).toBe('org-9');
    expect(post).toHaveBeenCalledWith('/api/invites/{token}/accept', {
      params: { path: { token: 'token-123' } },
    });
  });

  it('RF-ORG-05 shows the same message for every invalid invitation', async () => {
    mockApi({ signedIn: false, invalid: true });
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Invitation unavailable' })).toBeVisible();
    expect(screen.getByText('This invitation is invalid or has expired.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Go to the dashboard' })).toHaveAttribute(
      'href',
      '/en/app',
    );
  });

  it('RF-ORG-05 shows the invalid state when accepting a token that just expired', async () => {
    mockApi({ signedIn: true });
    post.mockResolvedValue(apiFailure(410, 'INVITE_INVALID'));
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Accept invitation' }));

    expect(await screen.findByText('This invitation is invalid or has expired.')).toBeVisible();
    expect(push).not.toHaveBeenCalled();
  });

  it('RF-ORG-05 links to the app when the user already belongs to the organization', async () => {
    mockApi({ signedIn: true });
    post.mockResolvedValue(apiFailure(409, 'ALREADY_MEMBER'));
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Accept invitation' }));

    expect(await screen.findByText('You already belong to Acme.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Go to the dashboard' })).toHaveAttribute(
      'href',
      '/en/app',
    );
  });

  it('RF-ORG-05 keeps the page and shows the error when the organization limit is reached', async () => {
    mockApi({ signedIn: true });
    post.mockResolvedValue(apiFailure(422, 'LIMIT_ORGANIZATIONS'));
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Accept invitation' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You have reached the maximum number of organizations.',
    );
    expect(screen.getByRole('button', { name: 'Accept invitation' })).toBeEnabled();
  });
});
