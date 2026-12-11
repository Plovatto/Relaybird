import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import type { Member } from '@/lib/api/members';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { TeamPage } from './team-page';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const patch = vi.mocked(apiClient.PATCH) as unknown as ReturnType<typeof vi.fn>;
const del = vi.mocked(apiClient.DELETE) as unknown as ReturnType<typeof vi.fn>;

const ana = member('m-1', 'user-1', 'Ana Souza', 'owner');
const bruno = member('m-2', 'user-2', 'Bruno Lima', 'admin');
const carla = member('m-3', 'user-3', 'Carla Dias', 'agent');

function member(id: string, userId: string, name: string, role: Member['role']): Member {
  return {
    id,
    userId,
    name,
    email: `${name.split(' ')[0]?.toLowerCase()}@example.com`,
    role,
    joinedAt: '2026-03-04T12:00:00.000Z',
  };
}

function mockApi(role: 'owner' | 'admin' | 'agent', items: Member[]) {
  get.mockImplementation(async (path: string) => {
    if (path === '/api/me') {
      return apiData(buildMe([buildMembership(role)]));
    }
    return apiData({ items: path === '/api/orgs/{orgId}/invites' ? [] : items });
  });
}

function row(name: string) {
  return screen.getByRole('row', { name: new RegExp(name) });
}

describe('TeamPage', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    patch.mockReset();
    del.mockReset();
  });

  it('RN-02 owner sees role controls on admins and agents but not on self', async () => {
    mockApi('owner', [ana, bruno, carla]);
    renderInSession(<TeamPage />);

    await screen.findByText('Bruno Lima');

    expect(within(row('Bruno Lima')).getByLabelText('Role of Bruno Lima')).toBeInTheDocument();
    expect(within(row('Carla Dias')).getByLabelText('Role of Carla Dias')).toBeInTheDocument();
    expect(within(row('Ana Souza')).queryByRole('combobox')).not.toBeInTheDocument();
    expect(within(row('Ana Souza')).queryByRole('button')).not.toBeInTheDocument();
  });

  it('RN-03 admin sees controls only on agents', async () => {
    mockApi('admin', [ana, bruno, carla]);
    renderInSession(<TeamPage />);

    await screen.findByText('Carla Dias');

    expect(within(row('Carla Dias')).getByLabelText('Role of Carla Dias')).toBeInTheDocument();
    expect(within(row('Carla Dias')).getByRole('button', { name: /Remove/ })).toBeInTheDocument();
    expect(within(row('Ana Souza')).queryByRole('combobox')).not.toBeInTheDocument();
    expect(within(row('Bruno Lima')).queryByRole('combobox')).not.toBeInTheDocument();
    expect(within(row('Bruno Lima')).queryByRole('button')).not.toBeInTheDocument();
  });

  it('RF-ORG-07 the phone card labels the joined date with "Joined"', async () => {
    mockApi('owner', [ana, carla]);
    renderInSession(<TeamPage />);

    await screen.findByText('Carla Dias');

    const label = within(row('Carla Dias')).getByText('Joined');
    expect(label).toHaveClass('sm:hidden');
    expect(label.parentElement).toHaveTextContent('Joined Mar 4, 2026');
  });

  it('RF-UI-02 an agent sees a no-access state and the members are never requested', async () => {
    mockApi('agent', [ana]);
    renderInSession(<TeamPage />);

    expect(await screen.findByText('You do not have access to this page')).toBeInTheDocument();
    expect(get).not.toHaveBeenCalledWith('/api/orgs/{orgId}/members', expect.anything());
  });

  it('RF-ORG-07 changing a role sends the new role', async () => {
    mockApi('owner', [ana, bruno, carla]);
    patch.mockResolvedValue(apiData({ ...carla, role: 'admin' }));
    renderInSession(<TeamPage />);

    fireEvent.change(await screen.findByLabelText('Role of Carla Dias'), {
      target: { value: 'admin' },
    });

    await waitFor(() =>
      expect(patch).toHaveBeenCalledWith('/api/orgs/{orgId}/members/{memberId}', {
        params: { path: { orgId: 'org-1', memberId: 'm-3' } },
        body: { role: 'admin' },
      }),
    );
  });

  it('RN-02 shows FORBIDDEN by code when the API refuses a role change', async () => {
    mockApi('admin', [ana, carla]);
    patch.mockResolvedValue(apiFailure(403, 'FORBIDDEN'));
    renderInSession(<TeamPage />);

    fireEvent.change(await screen.findByLabelText('Role of Carla Dias'), {
      target: { value: 'admin' },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You do not have permission to do this.',
    );
  });

  it('RN-02 removing a member asks for confirmation first', async () => {
    mockApi('owner', [ana, carla]);
    del.mockResolvedValue({ response: new Response(null, { status: 204 }) });
    renderInSession(<TeamPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Remove Carla Dias' }));

    expect(del).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog', { name: 'Remove member' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove member' }));

    await waitFor(() =>
      expect(del).toHaveBeenCalledWith('/api/orgs/{orgId}/members/{memberId}', {
        params: { path: { orgId: 'org-1', memberId: 'm-3' } },
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('RN-02 cancelling the removal keeps the member', async () => {
    mockApi('owner', [ana, carla]);
    renderInSession(<TeamPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Remove Carla Dias' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(del).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('RN-02 shows OWNER_REQUIRED by code inside the removal dialog', async () => {
    mockApi('admin', [ana, carla]);
    del.mockResolvedValue(apiFailure(403, 'OWNER_REQUIRED'));
    renderInSession(<TeamPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Remove Carla Dias' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove member' }),
    );

    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent(
      'Only the organization owner can do this.',
    );
  });

  it('shows a loading state while the members load', async () => {
    get.mockImplementation(async (path: string) =>
      path === '/api/me'
        ? apiData(buildMe([buildMembership('owner')]))
        : new Promise(() => undefined),
    );
    renderInSession(<TeamPage />);

    expect(await screen.findByRole('heading', { name: 'Team' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows an empty state when there are no members', async () => {
    mockApi('owner', []);
    renderInSession(<TeamPage />);

    expect(await screen.findByText('No members yet')).toBeInTheDocument();
  });

  it('shows an error state and retries when the members fail to load', async () => {
    let attempts = 0;
    get.mockImplementation(async (path: string) => {
      if (path === '/api/me') {
        return apiData(buildMe([buildMembership('owner')]));
      }
      if (path === '/api/orgs/{orgId}/invites') {
        return apiData({ items: [] });
      }
      attempts += 1;
      return attempts === 1 ? apiFailure(500, 'INTERNAL_ERROR') : apiData({ items: [ana] });
    });
    renderInSession(<TeamPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Ana Souza')).toBeInTheDocument();
  });
});
