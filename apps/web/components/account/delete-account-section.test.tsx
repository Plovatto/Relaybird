import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import { apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { DeleteAccountSection } from './delete-account-section';

const push = vi.fn();

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return { ...navigationMock, useRouter: () => ({ push }) };
});

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), DELETE: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const del = vi.mocked(apiClient.DELETE) as unknown as ReturnType<typeof vi.fn>;

async function openDialog() {
  fireEvent.click(await screen.findByRole('button', { name: 'Delete my account' }));
  return screen.findByRole('dialog', { name: 'Delete your account?' });
}

describe('DeleteAccountSection', () => {
  beforeEach(() => {
    push.mockReset();
    get.mockReset();
    del.mockReset();
    get.mockResolvedValue({
      data: buildMe([buildMembership('agent')]),
      response: new Response(null, { status: 200 }),
    });
  });

  it('RF-AUTH-10 keeps the confirm button disabled until the password is typed', async () => {
    renderInSession(<DeleteAccountSection />);

    const dialog = await openDialog();
    const confirm = within(dialog).getByRole('button', { name: 'Delete account' });
    expect(confirm).toBeDisabled();

    fireEvent.change(within(dialog).getByLabelText('Your password'), {
      target: { value: 'secret-password' },
    });

    expect(confirm).toBeEnabled();
    expect(del).not.toHaveBeenCalled();
  });

  it('RF-AUTH-10 deletes the account with the password and goes to the landing page', async () => {
    del.mockResolvedValue({ response: new Response(null, { status: 204 }) });
    renderInSession(<DeleteAccountSection />);

    const dialog = await openDialog();
    fireEvent.change(within(dialog).getByLabelText('Your password'), {
      target: { value: 'secret-password' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete account' }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/'));
    expect(del).toHaveBeenCalledWith('/api/me', { body: { password: 'secret-password' } });
  });

  it('RF-AUTH-10 OWNER_REQUIRED lists the organizations the user owns', async () => {
    get.mockResolvedValue({
      data: buildMe([
        buildMembership('owner', 'org-1', 'Acme'),
        buildMembership('admin', 'org-2', 'Globex'),
        buildMembership('owner', 'org-3', 'Initech'),
      ]),
      response: new Response(null, { status: 200 }),
    });
    del.mockResolvedValue(apiFailure(403, 'OWNER_REQUIRED'));
    renderInSession(<DeleteAccountSection />);

    const dialog = await openDialog();
    fireEvent.change(within(dialog).getByLabelText('Your password'), {
      target: { value: 'secret-password' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete account' }));

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('You still own organizations')).toBeInTheDocument();
    expect(within(alert).getByRole('link', { name: 'Open settings of Acme' })).toHaveAttribute(
      'href',
      '/en/app/settings/organization',
    );
    expect(
      within(alert).getByRole('link', { name: 'Open settings of Initech' }),
    ).toBeInTheDocument();
    expect(within(alert).queryByText(/Globex/)).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it('RF-AUTH-10 shows other errors inside the dialog', async () => {
    del.mockResolvedValue(apiFailure(401, 'INVALID_CREDENTIALS'));
    renderInSession(<DeleteAccountSection />);

    const dialog = await openDialog();
    fireEvent.change(within(dialog).getByLabelText('Your password'), {
      target: { value: 'wrong-password' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete account' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Incorrect email or password.',
    );
    expect(push).not.toHaveBeenCalled();
  });
});
