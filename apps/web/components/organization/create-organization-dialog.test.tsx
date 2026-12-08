import { fireEvent, screen, waitFor } from '@testing-library/react';
import { useCurrentOrg } from '@/components/session/session-context';
import { CURRENT_ORG_STORAGE_KEY } from '@/components/session/use-stored-org-id';
import { apiClient } from '@/lib/api/client';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { CreateOrganizationDialog } from './create-organization-dialog';

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn(), POST: vi.fn() } }));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;
const onClose = vi.fn();

const beta = buildMembership('owner', 'org-2', 'Beta');

function CurrentOrgName() {
  return <p data-testid="current">{useCurrentOrg()?.organization.name}</p>;
}

function renderDialog() {
  return renderInSession(
    <>
      <CurrentOrgName />
      <CreateOrganizationDialog onClose={onClose} />
    </>,
  );
}

async function submitName(name: string) {
  fireEvent.change(await screen.findByLabelText('Organization name'), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: 'Create organization' }));
}

describe('CreateOrganizationDialog', () => {
  beforeEach(() => {
    localStorage.clear();
    onClose.mockReset();
    post.mockReset();
    get.mockReset();
    get.mockResolvedValue(apiData(buildMe([buildMembership('owner', 'org-1', 'Acme')])));
  });

  it('RF-ORG-01 requires a name before calling the API', async () => {
    renderDialog();

    await submitName('  ');

    expect(await screen.findByText('This field is required.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-ORG-01 creates the organization and makes it the current one', async () => {
    post.mockResolvedValue(apiData(beta.organization, 201));
    renderDialog();
    expect(await screen.findByTestId('current')).toHaveTextContent('Acme');
    get.mockResolvedValue(apiData(buildMe([buildMembership('owner', 'org-1', 'Acme'), beta])));

    await submitName('Beta');

    await waitFor(() => expect(screen.getByTestId('current')).toHaveTextContent('Beta'));
    expect(post).toHaveBeenCalledWith('/api/orgs', { body: { name: 'Beta' } });
    expect(localStorage.getItem(CURRENT_ORG_STORAGE_KEY)).toBe('org-2');
    expect(onClose).toHaveBeenCalled();
  });

  it('RN-04 creating a fourth owned organization shows the limit message', async () => {
    post.mockResolvedValue(apiFailure(422, 'LIMIT_ORGANIZATIONS'));
    renderDialog();

    await submitName('Delta');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You have reached the maximum number of organizations.',
    );
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByTestId('current')).toHaveTextContent('Acme');
  });

  it('closes without creating when cancelled', async () => {
    renderDialog();

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalled();
    expect(post).not.toHaveBeenCalled();
  });
});
