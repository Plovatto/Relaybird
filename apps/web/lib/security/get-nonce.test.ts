import { headers } from 'next/headers';
import { getNonce } from './get-nonce';

vi.mock('next/headers', () => ({ headers: vi.fn() }));

describe('getNonce', () => {
  it('SEG-06 reads the per-request nonce from the x-nonce header', async () => {
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-nonce': 'abc123' }) as never);

    expect(await getNonce()).toBe('abc123');
  });

  it('returns undefined when the proxy did not set a nonce', async () => {
    vi.mocked(headers).mockResolvedValue(new Headers() as never);

    expect(await getNonce()).toBeUndefined();
  });
});
