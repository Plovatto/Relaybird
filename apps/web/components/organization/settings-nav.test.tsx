import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { SessionProvider } from '@/components/session/session-context';
import en from '@/messages/en.json';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { setMockPathname } from '@/test-utils/navigation-mock';
import { SettingsNav } from './settings-nav';

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

function renderNav(role: 'owner' | 'admin' | 'agent') {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <QueryClientProvider client={new QueryClient()}>
        <SessionProvider me={buildMe([buildMembership(role)])}>
          <SettingsNav />
        </SessionProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('SettingsNav', () => {
  beforeEach(() => {
    localStorage.clear();
    setMockPathname('/app/settings/organization');
  });

  it.each(['owner', 'admin'] as const)('RF-UI-02 %s sees the organization section', (role) => {
    renderNav(role);

    expect(screen.getByRole('link', { name: 'Organization' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it.each(['owner', 'admin'] as const)('RF-UI-02 %s sees the team section', (role) => {
    renderNav(role);

    expect(screen.getByRole('link', { name: 'Team' })).toHaveAttribute(
      'href',
      '/en/app/settings/team',
    );
  });

  it.each(['owner', 'admin'] as const)('RF-UI-02 %s sees the assistant section', (role) => {
    renderNav(role);

    expect(screen.getByRole('link', { name: 'Assistant' })).toHaveAttribute(
      'href',
      '/en/app/settings/assistant',
    );
  });

  it.each(['owner', 'admin'] as const)('RF-UI-02 %s sees the widget section', (role) => {
    renderNav(role);

    expect(screen.getByRole('link', { name: 'Widget' })).toHaveAttribute(
      'href',
      '/en/app/settings/widget',
    );
  });

  it.each(['owner', 'admin'] as const)('RF-UI-02 %s sees the webhooks section', (role) => {
    renderNav(role);

    expect(screen.getByRole('link', { name: 'Webhooks' })).toHaveAttribute(
      'href',
      '/en/app/settings/webhooks',
    );
  });

  it('RF-UI-02 an agent sees no settings sections', () => {
    renderNav('agent');

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});
