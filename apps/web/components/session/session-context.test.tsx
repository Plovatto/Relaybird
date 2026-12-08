import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { SessionProvider, useCan, useCurrentOrg, useSession } from './session-context';
import { CURRENT_ORG_STORAGE_KEY } from './use-stored-org-id';

function Probe() {
  const org = useCurrentOrg();
  const { switchOrganization } = useSession();
  const canRead = useCan('org:read');

  return (
    <div>
      <p data-testid="current">{org?.organization.id ?? 'none'}</p>
      <p data-testid="can">{String(canRead)}</p>
      <button type="button" onClick={() => switchOrganization('org-2')}>
        switch
      </button>
    </div>
  );
}

function renderSession(me = buildMe(), client = new QueryClient()) {
  const wrapper = ({ children }: Readonly<{ children: ReactNode }>) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(
    <SessionProvider me={me}>
      <Probe />
    </SessionProvider>,
    { wrapper },
  );
}

const twoOrgs = buildMe([
  buildMembership('owner', 'org-1', 'Acme'),
  buildMembership('agent', 'org-2', 'Beta'),
]);

describe('SessionProvider', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('uses the stored organization when it is still a membership', () => {
    localStorage.setItem(CURRENT_ORG_STORAGE_KEY, 'org-2');

    renderSession(twoOrgs);

    expect(screen.getByTestId('current')).toHaveTextContent('org-2');
  });

  it('falls back to the first membership when the stored id is gone', () => {
    localStorage.setItem(CURRENT_ORG_STORAGE_KEY, 'deleted-org');

    renderSession(twoOrgs);

    expect(screen.getByTestId('current')).toHaveTextContent('org-1');
  });

  it('has no current organization without memberships and cannot do anything', () => {
    renderSession(buildMe([]));

    expect(screen.getByTestId('current')).toHaveTextContent('none');
    expect(screen.getByTestId('can')).toHaveTextContent('false');
  });

  it('RF-UI-02 useCan follows the permissions of the current membership', () => {
    localStorage.setItem(CURRENT_ORG_STORAGE_KEY, 'org-1');
    const { unmount } = renderSession(twoOrgs);
    expect(screen.getByTestId('can')).toHaveTextContent('true');
    unmount();

    localStorage.setItem(CURRENT_ORG_STORAGE_KEY, 'org-2');
    renderSession(twoOrgs);
    expect(screen.getByTestId('can')).toHaveTextContent('false');
  });

  it('RF-ORG-02 switching changes the current organization and clears its scoped queries', () => {
    const client = new QueryClient();
    client.setQueryData(['org-1', 'members'], ['a']);
    client.setQueryData(['me'], { kept: true });
    renderSession(twoOrgs, client);

    act(() => {
      screen.getByRole('button', { name: 'switch' }).click();
    });

    expect(screen.getByTestId('current')).toHaveTextContent('org-2');
    expect(localStorage.getItem(CURRENT_ORG_STORAGE_KEY)).toBe('org-2');
    expect(client.getQueryData(['org-1', 'members'])).toBeUndefined();
    expect(client.getQueryData(['me'])).toEqual({ kept: true });
  });
});
