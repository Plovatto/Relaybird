import { QueryClient } from '@tanstack/react-query';
import { ApiError, isUnauthenticatedError } from './api-error';

const MAX_RETRIES = 1;
const STALE_TIME_MS = 30_000;

export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false;
  }
  return failureCount < MAX_RETRIES;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetry, staleTime: STALE_TIME_MS, refetchOnWindowFocus: false },
    },
  });
}

export function subscribeToUnauthenticated(client: QueryClient, handler: () => void): () => void {
  const report = (error: unknown) => {
    if (isUnauthenticatedError(error)) {
      handler();
    }
  };
  const unsubscribeQueries = client.getQueryCache().subscribe((event) => {
    if (event.type === 'updated' && event.action.type === 'error') {
      report(event.action.error);
    }
  });
  const unsubscribeMutations = client.getMutationCache().subscribe((event) => {
    if (event.type === 'updated' && event.action.type === 'error') {
      report(event.action.error);
    }
  });

  return () => {
    unsubscribeQueries();
    unsubscribeMutations();
  };
}
