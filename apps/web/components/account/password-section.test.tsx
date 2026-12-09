import { fireEvent, screen } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { PasswordSection } from './password-section';

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn(), POST: vi.fn() } }));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;

async function fillAndSubmit(current: string, next: string, confirm: string) {
  fireEvent.change(await screen.findByLabelText('Current password'), {
    target: { value: current },
  });
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: next } });
  fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: confirm } });
  fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
}

describe('PasswordSection', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    get.mockResolvedValue(apiData(buildMe()));
  });

  it('RF-AUTH-08 a confirmation that does not match is blocked client-side', async () => {
    renderInSession(<PasswordSection />);

    await fillAndSubmit('old-password-1', 'new-password-123', 'new-password-124');

    expect(await screen.findByText('The passwords do not match.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-AUTH-08 changing the password sends both values and says other sessions were signed out', async () => {
    post.mockResolvedValue(apiData(buildMe()));
    renderInSession(<PasswordSection />);

    await fillAndSubmit('old-password-1', 'new-password-123', 'new-password-123');

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Password changed. Your other sessions were signed out.',
    );
    expect(post).toHaveBeenCalledWith('/api/me/password', {
      body: { currentPassword: 'old-password-1', newPassword: 'new-password-123' },
    });
    expect(screen.getByLabelText('Current password')).toHaveValue('');
  });

  it('RF-AUTH-08 INVALID_CREDENTIALS is shown on a wrong current password and the form stays', async () => {
    post.mockResolvedValue(apiFailure(401, 'INVALID_CREDENTIALS'));
    renderInSession(<PasswordSection />);

    await fillAndSubmit('wrong-password-1', 'new-password-123', 'new-password-123');

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.');
    expect(screen.getByLabelText('New password')).toHaveValue('new-password-123');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('RF-AUTH-08 a new password shorter than 10 characters is blocked client-side', async () => {
    renderInSession(<PasswordSection />);

    await fillAndSubmit('old-password-1', 'short', 'short');

    expect(await screen.findByText('Use at least 10 characters.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });
});
