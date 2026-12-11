import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { MyOrganizations } from './my-organizations';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const patch = vi.mocked(apiClient.PATCH) as unknown as ReturnType<typeof vi.fn>;

function renderSection(isDemo = false) {
  const me = buildMe([buildMembership('agent', 'org-1', 'Acme')]);
  get.mockResolvedValue(apiData({ ...me, user: { ...me.user, isDemo } }));
  return renderInSession(<MyOrganizations />);
}

function getForm() {
  return screen.findByRole('form', { name: 'Display name in Acme' });
}

describe('DisplayNameForm', () => {
  beforeEach(() => {
    get.mockReset();
    patch.mockReset();
  });

  it('RF-HUM-07 saving sends the trimmed display name for the organization', async () => {
    patch.mockResolvedValue(
      apiData({ membershipId: 'membership-org-1', displayName: 'Ana from Acme' }),
    );
    renderSection();

    const form = await getForm();
    fireEvent.change(within(form).getByLabelText('Display name'), {
      target: { value: '  Ana from Acme  ' },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Save display name' }));

    await waitFor(() =>
      expect(patch).toHaveBeenCalledWith('/api/orgs/{orgId}/members/me', {
        params: { path: { orgId: 'org-1' } },
        body: { displayName: 'Ana from Acme' },
      }),
    );
    expect(await within(form).findByText('Display name saved.')).toBeInTheDocument();
  });

  it('RF-HUM-07 using the account name sends null and shows the returned name', async () => {
    patch.mockResolvedValue(
      apiData({ membershipId: 'membership-org-1', displayName: 'Ana Souza' }),
    );
    renderSection();

    const form = await getForm();
    fireEvent.change(within(form).getByLabelText('Display name'), { target: { value: 'Custom' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Use my account name' }));

    await waitFor(() =>
      expect(patch).toHaveBeenCalledWith('/api/orgs/{orgId}/members/me', {
        params: { path: { orgId: 'org-1' } },
        body: { displayName: null },
      }),
    );
    await waitFor(() =>
      expect(within(form).getByLabelText('Display name')).toHaveValue('Ana Souza'),
    );
  });

  it('RF-HUM-07 a name over 40 characters is refused before sending', async () => {
    renderSection();

    const form = await getForm();
    fireEvent.change(within(form).getByLabelText('Display name'), {
      target: { value: 'x'.repeat(41) },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Save display name' }));

    expect(await within(form).findByText(/40/)).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();
  });

  it('RF-HUM-07 a server validation error is shown on the field', async () => {
    patch.mockResolvedValue(
      apiFailure(400, 'VALIDATION_FAILED', { fields: { displayName: ['Too short'] } }),
    );
    renderSection();

    const form = await getForm();
    fireEvent.change(within(form).getByLabelText('Display name'), { target: { value: 'Ana' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Save display name' }));

    const field = within(form).getByLabelText('Display name');
    expect(await within(form).findByText('Too short')).toBeInTheDocument();
    expect(field).toHaveAttribute('aria-invalid', 'true');
  });

  it('RF-HUM-07 the form is hidden for the demo user', async () => {
    renderSection(true);

    expect(await screen.findByText('Acme')).toBeInTheDocument();
    expect(screen.queryByLabelText('Display name')).not.toBeInTheDocument();
  });
});
