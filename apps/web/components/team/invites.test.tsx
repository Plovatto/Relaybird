import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import type { Invite } from '@/lib/api/invites';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { TeamPage } from './team-page';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), POST: vi.fn(), DELETE: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;
const del = vi.mocked(apiClient.DELETE) as unknown as ReturnType<typeof vi.fn>;

const INVITE_URL = 'http://localhost:3100/invite/token-123';

const pending: Invite = {
  id: 'invite-1',
  role: 'agent',
  label: 'Bruno',
  createdBy: 'user-1',
  createdAt: '2026-03-04T12:00:00.000Z',
  expiresAt: '2026-03-11T12:00:00.000Z',
};

function mockApi(role: 'owner' | 'admin', invites: Invite[]) {
  get.mockImplementation(async (path: string) => {
    if (path === '/api/me') {
      return apiData(buildMe([buildMembership(role)]));
    }
    return apiData({ items: path === '/api/orgs/{orgId}/invites' ? invites : [] });
  });
}

function createdInvite(overrides: Partial<Invite> = {}) {
  return apiData(
    { invite: { ...pending, id: 'invite-2', ...overrides }, token: 'token-123', url: INVITE_URL },
    201,
  );
}

async function openDialog() {
  fireEvent.click(await screen.findByRole('button', { name: 'Invite member' }));
  return screen.getByRole('dialog', { name: 'Invite member' });
}

describe('Team invites', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    post.mockReset();
    del.mockReset();
  });

  it('RF-ORG-04 creates an invite with the chosen role and label and shows the link', async () => {
    mockApi('owner', []);
    post.mockResolvedValue(createdInvite());
    renderInSession(<TeamPage />);

    const dialog = await openDialog();
    fireEvent.change(within(dialog).getByLabelText('Role'), { target: { value: 'admin' } });
    fireEvent.change(within(dialog).getByLabelText('Label (optional)'), {
      target: { value: 'Bruno' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create invitation' }));

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/api/orgs/{orgId}/invites', {
        params: { path: { orgId: 'org-1' } },
        body: { role: 'admin', label: 'Bruno' },
      }),
    );
    expect(await screen.findByLabelText('Invitation link')).toHaveValue(INVITE_URL);
    expect(screen.getByText(/You will not see this link again/)).toBeInTheDocument();
  });

  it('RF-ORG-04 omits the label when it is left empty', async () => {
    mockApi('admin', []);
    post.mockResolvedValue(createdInvite({ label: null }));
    renderInSession(<TeamPage />);

    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create invitation' }));

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/api/orgs/{orgId}/invites', {
        params: { path: { orgId: 'org-1' } },
        body: { role: 'admin' },
      }),
    );
  });

  it('RN-03 only offers the admin and agent roles', async () => {
    mockApi('admin', []);
    renderInSession(<TeamPage />);

    const dialog = await openDialog();

    expect(
      within(within(dialog).getByLabelText('Role'))
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Admin', 'Agent']);
  });

  it('RF-ORG-04 the link is gone after closing the dialog', async () => {
    mockApi('owner', []);
    post.mockResolvedValue(createdInvite());
    renderInSession(<TeamPage />);

    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create invitation' }));
    await screen.findByLabelText('Invitation link');
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue(INVITE_URL)).not.toBeInTheDocument();
    await openDialog();
    expect(screen.queryByLabelText('Invitation link')).not.toBeInTheDocument();
  });

  it('RF-ORG-04 copy writes the invitation URL to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    mockApi('owner', []);
    post.mockResolvedValue(createdInvite());
    renderInSession(<TeamPage />);

    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create invitation' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Copy link' }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(INVITE_URL));
    expect(await screen.findByRole('status')).toHaveTextContent('Link copied');
  });

  it('RN-06 shows the used and limit values for PLAN_LIMIT_REACHED', async () => {
    mockApi('owner', []);
    post.mockResolvedValue(apiFailure(422, 'PLAN_LIMIT_REACHED', { limit: 2, used: 2 }));
    renderInSession(<TeamPage />);

    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create invitation' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Plan limit reached: 2 of 2 seats',
    );
  });

  it('RN-05 shows LIMIT_INVITES by code', async () => {
    mockApi('owner', []);
    post.mockResolvedValue(apiFailure(422, 'LIMIT_INVITES'));
    renderInSession(<TeamPage />);

    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create invitation' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'You have reached the maximum number of pending invitations.',
    );
  });

  it('RF-ORG-06 lists pending invites with role, label and expiry', async () => {
    mockApi('owner', [pending]);
    renderInSession(<TeamPage />);

    const item = within(await screen.findByRole('list', { name: 'Pending invitations' }))
      .getByText('Bruno')
      .closest('li');

    expect(item).toHaveTextContent('Agent');
    expect(item).toHaveTextContent('Expires');
  });

  it('RF-ORG-06 revoking asks for confirmation and then removes the row', async () => {
    let invites = [pending];
    get.mockImplementation(async (path: string) =>
      path === '/api/me'
        ? apiData(buildMe([buildMembership('owner')]))
        : apiData({ items: path === '/api/orgs/{orgId}/invites' ? invites : [] }),
    );
    del.mockImplementation(async () => {
      invites = [];
      return { response: new Response(null, { status: 204 }) };
    });
    renderInSession(<TeamPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Revoke Bruno' }));
    expect(del).not.toHaveBeenCalled();
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Revoke invitation' })).getByRole('button', {
        name: 'Revoke invitation',
      }),
    );

    await waitFor(() =>
      expect(del).toHaveBeenCalledWith('/api/orgs/{orgId}/invites/{id}', {
        params: { path: { orgId: 'org-1', id: 'invite-1' } },
      }),
    );
    await waitFor(() => expect(screen.queryByText('Bruno')).not.toBeInTheDocument());
    expect(await screen.findByText('No pending invitations')).toBeInTheDocument();
  });

  it('shows an empty state when there are no pending invites', async () => {
    mockApi('owner', []);
    renderInSession(<TeamPage />);

    expect(await screen.findByText('No pending invitations')).toBeInTheDocument();
  });
});
