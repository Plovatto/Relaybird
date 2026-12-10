'use client';

import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { ErrorState } from './error-state';
import { Skeleton } from './skeleton';

type QueryFallbackProps = Readonly<{
  error: Error | null;
  refetch: () => Promise<unknown>;
}>;

export function QueryFallback({ error, refetch }: QueryFallbackProps) {
  const getMessage = useApiErrorMessage();

  if (error) {
    return <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />;
  }
  return <Skeleton />;
}
