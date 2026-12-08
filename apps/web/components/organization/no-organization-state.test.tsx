import { fireEvent, screen } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import { apiData } from '@/test-utils/api-result';
import { buildMe } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { NoOrganizationState } from './no-organization-state';

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn(), POST: vi.fn() } }));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;

describe('NoOrganizationState', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    get.mockResolvedValue(apiData(buildMe([])));
  });

  it('RF-ORG-10 offers to create an organization when none is left', async () => {
    renderInSession(<NoOrganizationState />);

    fireEvent.click(await screen.findByRole('button', { name: 'Create organization' }));

    expect(await screen.findByRole('dialog', { name: 'Create organization' })).toBeInTheDocument();
  });
});
