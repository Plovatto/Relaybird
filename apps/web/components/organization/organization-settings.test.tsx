import { fireEvent, screen, waitFor } from '@testing-library/react';
import { OrganizationSwitcher } from '@/components/app-shell/organization-switcher';
import { apiClient } from '@/lib/api/client';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { OrganizationSettings } from './organization-settings';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), PATCH: vi.fn(), POST: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const patch = vi.mocked(apiClient.PATCH) as unknown as ReturnType<typeof vi.fn>;

function mockApi(role: 'owner' | 'admin' | 'agent') {
  const membership = buildMembership(role);
  get.mockImplementation(async (path: string) => {
    if (path === '/api/me') {
      return apiData(buildMe([membership]));
    }
    if (path === '/api/orgs/{orgId}/audit') {
      return apiData({ items: [], nextCursor: null });
    }
    return apiData({ ...membership.organization, timezone: 'Europe/Lisbon', defaultLocale: 'pt' });
  });
}

function renderSettings() {
  return renderInSession(
    <>
      <OrganizationSwitcher collapsed={false} />
      <OrganizationSettings />
    </>,
  );
}

describe('OrganizationSettings', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    patch.mockReset();
  });

  it.each(['owner', 'admin'] as const)(
    'RF-ORG-03 %s sees the form pre-filled from the organization',
    async (role) => {
      mockApi(role);
      renderSettings();

      expect(await screen.findByLabelText('Organization name')).toHaveValue('Acme');
      expect(screen.getByLabelText('Time zone')).toHaveValue('Europe/Lisbon');
      expect(screen.getByLabelText('Assistant default language')).toHaveValue('pt');
      expect(get).toHaveBeenCalledWith('/api/orgs/{orgId}', {
        params: { path: { orgId: 'org-1' } },
      });
    },
  );

  it('RF-ORG-03 lists the supported time zones', async () => {
    mockApi('owner');
    renderSettings();

    const select = await screen.findByLabelText('Time zone');

    expect(select).toContainElement(screen.getByRole('option', { name: 'America/Sao_Paulo' }));
    expect(select).toContainElement(screen.getByRole('option', { name: 'UTC' }));
  });

  it('RF-ORG-03 saving sends the values and updates the switcher name', async () => {
    mockApi('owner');
    patch.mockResolvedValue(
      apiData({
        ...buildMembership('owner').organization,
        name: 'Acme Labs',
        timezone: 'UTC',
        defaultLocale: 'en',
      }),
    );
    renderSettings();
    fireEvent.change(await screen.findByLabelText('Organization name'), {
      target: { value: 'Acme Labs' },
    });
    fireEvent.change(screen.getByLabelText('Time zone'), { target: { value: 'UTC' } });
    fireEvent.change(screen.getByLabelText('Assistant default language'), {
      target: { value: 'en' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Changes saved.');
    expect(patch).toHaveBeenCalledWith('/api/orgs/{orgId}', {
      params: { path: { orgId: 'org-1' } },
      body: { name: 'Acme Labs', timezone: 'UTC', defaultLocale: 'en' },
    });
    expect(screen.getByRole('button', { name: 'Organization: Acme Labs' })).toBeInTheDocument();
  });

  it('RF-ORG-03 shows the API refusal by code', async () => {
    mockApi('admin');
    patch.mockResolvedValue(apiFailure(403, 'FORBIDDEN'));
    renderSettings();
    fireEvent.change(await screen.findByLabelText('Organization name'), {
      target: { value: 'Acme Labs' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You do not have permission to do this.',
    );
  });

  it('RF-ORG-03 maps a validation error from the API onto the name field', async () => {
    mockApi('owner');
    patch.mockResolvedValue(
      apiFailure(400, 'VALIDATION_FAILED', { fields: { name: ['Name is not allowed.'] } }),
    );
    renderSettings();
    fireEvent.change(await screen.findByLabelText('Organization name'), {
      target: { value: 'Bad name' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Name is not allowed.')).toBeInTheDocument();
    expect(screen.getByLabelText('Organization name')).toHaveAttribute('aria-invalid', 'true');
  });

  it('RF-UI-02 an agent sees a no-access state and the organization is never requested', async () => {
    mockApi('agent');
    renderSettings();

    expect(await screen.findByText('You do not have access to this page')).toBeInTheDocument();
    expect(screen.queryByLabelText('Organization name')).not.toBeInTheDocument();
    expect(get).not.toHaveBeenCalledWith('/api/orgs/{orgId}', expect.anything());
  });

  it('shows an error state and retries when the organization fails to load', async () => {
    const membership = buildMembership('owner');
    let attempts = 0;
    get.mockImplementation(async (path: string) => {
      if (path === '/api/me') {
        return apiData(buildMe([membership]));
      }
      if (path === '/api/orgs/{orgId}/audit') {
        return apiData({ items: [], nextCursor: null });
      }
      attempts += 1;
      return attempts === 1 ? apiFailure(500, 'INTERNAL_ERROR') : apiData(membership.organization);
    });
    renderSettings();

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    await waitFor(() => expect(screen.getByLabelText('Organization name')).toHaveValue('Acme'));
  });
});
