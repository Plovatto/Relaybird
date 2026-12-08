import { ApiError } from './api-error';
import { createQueryClient, shouldRetry, subscribeToUnauthenticated } from './query-client';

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

describe('query client unauthenticated handler', () => {
  async function failQuery(onUnauthenticated: () => void, error: ApiError) {
    const client = createQueryClient();
    subscribeToUnauthenticated(client, onUnauthenticated);
    await client
      .fetchQuery({
        queryKey: ['probe'],
        queryFn: () => Promise.reject(error),
        retry: false,
      })
      .catch(() => undefined);
  }

  it('calls the handler when a query fails with UNAUTHENTICATED', async () => {
    const onUnauthenticated = vi.fn();

    await failQuery(onUnauthenticated, new ApiError({ status: 401, code: 'UNAUTHENTICATED' }));

    expect(onUnauthenticated).toHaveBeenCalledTimes(1);
  });

  it('does not call the handler for another code with the same status', async () => {
    const onUnauthenticated = vi.fn();

    await failQuery(onUnauthenticated, new ApiError({ status: 401, code: 'INVALID_CREDENTIALS' }));

    expect(onUnauthenticated).not.toHaveBeenCalled();
  });

  it('calls the handler when a mutation fails with UNAUTHENTICATED', async () => {
    const onUnauthenticated = vi.fn();
    const client = createQueryClient();
    subscribeToUnauthenticated(client, onUnauthenticated);

    await client
      .getMutationCache()
      .build(client, {
        mutationFn: () => Promise.reject(new ApiError({ status: 401, code: 'UNAUTHENTICATED' })),
      })
      .execute(undefined)
      .catch(() => undefined);

    expect(onUnauthenticated).toHaveBeenCalledTimes(1);
  });
});
