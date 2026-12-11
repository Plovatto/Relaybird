import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { OrganizationSwitcher } from '@/components/app-shell/organization-switcher';
import { CURRENT_ORG_STORAGE_KEY } from '@/components/session/use-stored-org-id';
import { apiClient } from '@/lib/api/client';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { MyOrganizations } from './my-organizations';

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn(), POST: vi.fn() } }));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;

const acme = buildMembership('owner', 'org-1', 'Acme');
const globex = buildMembership('agent', 'org-2', 'Globex');

function renderSection() {
  return renderInSession(
    <>
      <OrganizationSwitcher collapsed={false} />
      <MyOrganizations />
    </>,
  );
}

describe('MyOrganizations', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    post.mockReset();
    get.mockResolvedValue(apiData(buildMe([acme, globex])));
  });

  it('RF-ORG-08 lists each organization with the role and hides Leave for owned ones', async () => {
    renderSection();

    const list = await screen.findByRole('list');
    const owned = within(list).getByText('Acme').closest('li');
    const joined = within(list).getByText('Globex').closest('li');

    expect(owned).not.toBeNull();
    expect(joined).not.toBeNull();
    expect(within(owned as HTMLElement).getByText('Owner')).toBeInTheDocument();
    expect(
      within(owned as HTMLElement).queryByRole('button', { name: /Leave/ }),
    ).not.toBeInTheDocument();
    expect(within(joined as HTMLElement).getByText('Agent')).toBeInTheDocument();
    expect(
      within(joined as HTMLElement).getByRole('button', { name: /Leave/ }),
    ).toBeInTheDocument();
  });

  it('RF-ORG-08 leaving removes the organization from the switcher and falls back to another', async () => {
    localStorage.setItem(CURRENT_ORG_STORAGE_KEY, 'org-2');
    post.mockResolvedValue({ response: new Response(null, { status: 204 }) });
    renderSection();

    fireEvent.click(await screen.findByRole('button', { name: 'Leave Globex' }));
    get.mockResolvedValue(apiData(buildMe([acme])));
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Leave organization' })).getByRole('button', {
        name: 'Leave organization',
      }),
    );

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/api/orgs/{orgId}/members/me/leave', {
        params: { path: { orgId: 'org-2' } },
      }),
    );
    expect(await screen.findByRole('button', { name: 'Organization: Acme' })).toBeInTheDocument();
    expect(within(screen.getByRole('list')).queryByText('Globex')).not.toBeInTheDocument();
  });

  it('RF-ORG-08 cancelling the confirmation does not leave', async () => {
    renderSection();

    fireEvent.click(await screen.findByRole('button', { name: 'Leave Globex' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(post).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('RF-ORG-08 shows OWNER_REQUIRED by code and keeps the organization', async () => {
    post.mockResolvedValue(apiFailure(403, 'OWNER_REQUIRED'));
    renderSection();

    fireEvent.click(await screen.findByRole('button', { name: 'Leave Globex' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Leave organization' }),
    );

    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent(
      'Only the organization owner can do this.',
    );
    expect(within(screen.getByRole('list')).getByText('Globex')).toBeInTheDocument();
  });

  it('RF-UI-06 Leave and Create organization are hidden for the demo user', async () => {
    get.mockResolvedValue(
      apiData(buildMe([buildMembership('agent', 'org-demo', 'Fernwood', true)], true)),
    );
    renderSection();

    await screen.findByText('Fernwood', { selector: 'span[title]' });
    expect(screen.queryByRole('button', { name: /Leave/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Organization:/ }));

    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create organization' })).not.toBeInTheDocument();
  });
});
