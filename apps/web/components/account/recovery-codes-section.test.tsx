import { fireEvent, screen, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { RecoveryCodesSection } from './recovery-codes-section';

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn(), POST: vi.fn() } }));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;

const CODES = Array.from({ length: 8 }, (_, index) => `abcd-efg${index}`);

async function submitPassword(password: string) {
  fireEvent.change(await screen.findByLabelText('Password'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Generate new codes' }));
}

describe('RecoveryCodesSection', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    get.mockResolvedValue(apiData(buildMe()));
  });

  it('RF-AUTH-02 regenerating shows 8 new codes once', async () => {
    post.mockResolvedValue(apiData({ recoveryCodes: CODES }));
    renderInSession(<RecoveryCodesSection />);

    expect(screen.queryByRole('list', { name: 'Recovery codes' })).not.toBeInTheDocument();
    await submitPassword('correct-horse-battery');

    const list = await screen.findByRole('list', { name: 'Recovery codes' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(8);
    expect(post).toHaveBeenCalledWith('/api/me/recovery-codes', {
      body: { password: 'correct-horse-battery' },
    });
    expect(screen.getByLabelText('Password')).toHaveValue('');
  });

  it('RF-AUTH-02 a wrong password shows the error and no codes', async () => {
    post.mockResolvedValue(apiFailure(401, 'INVALID_CREDENTIALS'));
    renderInSession(<RecoveryCodesSection />);

    await submitPassword('wrong-password-1');

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.');
    expect(screen.queryByRole('list', { name: 'Recovery codes' })).not.toBeInTheDocument();
  });

  it('RF-AUTH-02 the password is required before calling the API', async () => {
    renderInSession(<RecoveryCodesSection />);

    await submitPassword('');

    expect(await screen.findByText('This field is required.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });
});
