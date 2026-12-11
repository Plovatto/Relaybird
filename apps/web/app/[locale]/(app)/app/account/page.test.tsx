import { screen } from '@testing-library/react';
import { createTranslator } from 'next-intl';
import { apiClient } from '@/lib/api/client';
import en from '@/messages/en.json';
import { apiData } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import AccountPage from './page';

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async (namespace: string) =>
    createTranslator({ locale: 'en', messages: en, namespace } as never),
  ),
}));

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn() } }));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;

async function renderAccountPage(me: ReturnType<typeof buildMe>) {
  get.mockImplementation(async (path: string) =>
    path === '/api/me/sessions' ? apiData({ items: [], nextCursor: null }) : apiData(me),
  );
  renderInSession(await AccountPage({ params: Promise.resolve({ locale: 'en' }) }));
  await screen.findByRole('heading', { name: 'Profile' });
}

describe('AccountPage', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('RF-UI-06 password, recovery codes and delete account are hidden for the demo user', async () => {
    await renderAccountPage(
      buildMe([buildMembership('agent', 'org-demo', 'Fernwood', true)], true),
    );

    expect(screen.getByRole('heading', { name: 'Sessions' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Password' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Recovery codes' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Delete account' })).not.toBeInTheDocument();
  });

  it('RF-UI-06 every account section shows for a regular user', async () => {
    await renderAccountPage(buildMe());

    expect(screen.getByRole('heading', { name: 'Password' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Recovery codes' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Delete account' })).toBeInTheDocument();
  });
});
