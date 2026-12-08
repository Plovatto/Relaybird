import { ApiError } from './api-error';
import { createQueryClient, shouldRetry } from './query-client';

describe('query client retry policy', () => {
  it('does not retry client errors', () => {
    const error = new ApiError({ status: 404, code: 'NOT_FOUND' });

    expect(shouldRetry(0, error)).toBe(false);
  });

  it('retries a server error once', () => {
    const error = new ApiError({ status: 500, code: 'INTERNAL_ERROR' });

    expect(shouldRetry(0, error)).toBe(true);
    expect(shouldRetry(1, error)).toBe(false);
  });

  it('retries a network failure once', () => {
    expect(shouldRetry(0, new ApiError({ status: 0, code: 'NETWORK_ERROR' }))).toBe(true);
    expect(shouldRetry(1, new TypeError('fetch failed'))).toBe(false);
  });

  it('uses the policy as the default for queries', () => {
    expect(createQueryClient().getDefaultOptions().queries?.retry).toBe(shouldRetry);
  });
});
