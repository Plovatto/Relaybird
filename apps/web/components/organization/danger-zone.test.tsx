import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { OrganizationSwitcher } from '@/components/app-shell/organization-switcher';
import { apiClient } from '@/lib/api/client';
import type { Member } from '@/lib/api/members';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { DangerZone } from './danger-zone';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), POST: vi.fn(), DELETE: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;
const del = vi.mocked(apiClient.DELETE) as unknown as ReturnType<typeof vi.fn>;

const ana = member('m-1', 'Ana Souza', 'owner');
const bruno = member('m-2', 'Bruno Lima', 'admin');
const carla = member('m-3', 'Carla Dias', 'agent');
const diego = member('m-4', 'Diego Reis', 'admin');

function member(id: string, name: string, role: Member['role']): Member {
  return {
    id,
    userId: `user-${id}`,
    name,
    email: `${name.split(' ')[0]?.toLowerCase()}@example.com`,
    role,
    joinedAt: '2026-03-04T12:00:00.000Z',
  };
}

function mockApi(role: 'owner' | 'admin', items: Member[] = [ana, bruno, carla, diego]) {
  get.mockImplementation(async (path: string) =>
    path === '/api/me'
      ? apiData(buildMe([buildMembership(role), buildMembership('owner', 'org-2', 'Beta')]))
      : apiData({ items }),
  );
}

function renderZone() {
  return renderInSession(
    <>
      <OrganizationSwitcher collapsed={false} />
      <DangerZone />
    </>,
  );
}

async function openDialog(name: string) {
  fireEvent.click(await screen.findByRole('button', { name }));
  return screen.findByRole('dialog', { name });
}

describe('DangerZone', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    post.mockReset();
    del.mockReset();
  });

  it('RF-UI-02 is hidden from an admin', async () => {
    mockApi('admin');
    renderZone();

    await screen.findByRole('button', { name: 'Organization: Acme' });

    expect(screen.queryByText('Danger zone')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Transfer ownership' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete organization' })).not.toBeInTheDocument();
  });

  it('RF-ORG-09 the picker lists only the admins', async () => {
    mockApi('owner');
    renderZone();

    const dialog = await openDialog('Transfer ownership');
    await within(dialog).findByRole('option', { name: /Bruno Lima/ });

    expect(within(dialog).getByRole('option', { name: /Diego Reis/ })).toBeInTheDocument();
    expect(within(dialog).queryByRole('option', { name: /Carla Dias/ })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('option', { name: /Ana Souza/ })).not.toBeInTheDocument();
  });

  it('RF-ORG-09 shows an empty state and blocks the transfer when there is no admin', async () => {
    mockApi('owner', [ana, carla]);
    renderZone();

    const dialog = await openDialog('Transfer ownership');

    expect(await within(dialog).findByText(/no admins to receive/)).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText('Your password'), {
      target: { value: 'secret-password' },
    });
    expect(within(dialog).getByRole('button', { name: 'Transfer ownership' })).toBeDisabled();
  });

  it('RF-ORG-09 transfers the ownership to the chosen admin with the password', async () => {
    mockApi('owner');
    post.mockResolvedValue({ response: new Response(null, { status: 204 }) });
    renderZone();

    const dialog = await openDialog('Transfer ownership');
    const confirm = within(dialog).getByRole('button', { name: 'Transfer ownership' });
    expect(confirm).toBeDisabled();
    fireEvent.change(await within(dialog).findByLabelText('New owner'), {
      target: { value: 'm-4' },
    });
    fireEvent.change(within(dialog).getByLabelText('Your password'), {
      target: { value: 'secret-password' },
    });
    fireEvent.click(confirm);

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/api/orgs/{orgId}/transfer-ownership', {
        params: { path: { orgId: 'org-1' } },
        body: { memberId: 'm-4', password: 'secret-password' },
      }),
    );
  });

  it('RF-UI-03 the delete button is enabled only when the typed name matches', async () => {
    mockApi('owner');
    renderZone();

    const dialog = await openDialog('Delete organization');
    const confirm = within(dialog).getByRole('button', { name: 'Delete organization' });
    fireEvent.change(within(dialog).getByLabelText('Your password'), {
      target: { value: 'secret-password' },
    });
    const typed = within(dialog).getByLabelText('Type Acme to confirm');

    fireEvent.change(typed, { target: { value: 'acme' } });
    expect(confirm).toBeDisabled();
    fireEvent.change(typed, { target: { value: 'Acme' } });
    expect(confirm).toBeEnabled();
  });

  it('RF-ORG-10 INVALID_CREDENTIALS is shown without closing the dialog', async () => {
    mockApi('owner');
    del.mockResolvedValue(apiFailure(401, 'INVALID_CREDENTIALS'));
    renderZone();

    const dialog = await openDialog('Delete organization');
    fireEvent.change(within(dialog).getByLabelText('Type Acme to confirm'), {
      target: { value: 'Acme' },
    });
    fireEvent.change(within(dialog).getByLabelText('Your password'), {
      target: { value: 'wrong-password' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete organization' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Incorrect email or password.',
    );
    expect(screen.getByRole('dialog', { name: 'Delete organization' })).toBeInTheDocument();
  });

  it('RF-ORG-10 after the deletion the current organization changes', async () => {
    mockApi('owner');
    del.mockResolvedValue({ response: new Response(null, { status: 204 }) });
    renderZone();

    const dialog = await openDialog('Delete organization');
    fireEvent.change(within(dialog).getByLabelText('Type Acme to confirm'), {
      target: { value: 'Acme' },
    });
    fireEvent.change(within(dialog).getByLabelText('Your password'), {
      target: { value: 'secret-password' },
    });
    get.mockImplementation(async (path: string) =>
      path === '/api/me'
        ? apiData(buildMe([buildMembership('owner', 'org-2', 'Beta')]))
        : apiData({ items: [] }),
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete organization' }));

    expect(await screen.findByRole('button', { name: 'Organization: Beta' })).toBeInTheDocument();
    expect(del).toHaveBeenCalledWith('/api/orgs/{orgId}', {
      params: { path: { orgId: 'org-1' } },
      body: { name: 'Acme', password: 'secret-password' },
    });
  });
});
