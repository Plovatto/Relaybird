import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { SessionProvider } from './session-context';
import { SettingsRedirect } from './settings-redirect';

const replace = vi.fn();

vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ replace }),
}));

function renderRedirect(role: 'owner' | 'admin' | 'agent') {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <QueryClientProvider client={new QueryClient()}>
        <SessionProvider me={buildMe([buildMembership(role)])}>
          <SettingsRedirect />
        </SessionProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('SettingsRedirect', () => {
  beforeEach(() => {
    replace.mockReset();
    localStorage.clear();
  });

  it.each(['owner', 'admin'] as const)('sends %s to the organization settings', async (role) => {
    renderRedirect(role);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/app/settings/organization'));
  });

  it('RF-UI-02 sends an agent away from settings to the dashboard home', async () => {
    renderRedirect('agent');

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/app'));
  });
});
