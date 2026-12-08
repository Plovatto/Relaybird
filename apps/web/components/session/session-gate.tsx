'use client';

import type { ReactNode } from 'react';
import { MAIN_CONTENT_ID } from '@/components/layout/skip-link';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { isUnauthenticatedError } from '@/lib/api/api-error';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { useMe } from '@/lib/api/use-me';
import { SessionProvider } from './session-context';

function GateFrame({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main id={MAIN_CONTENT_ID} tabIndex={-1} className="mx-auto w-full max-w-md p-6">
      {children}
    </main>
  );
}

export function SessionGate({ children }: Readonly<{ children: ReactNode }>) {
  const getMessage = useApiErrorMessage();
  const { data, error, refetch } = useMe();

  if (data) {
    return <SessionProvider me={data}>{children}</SessionProvider>;
  }

  if (error && !isUnauthenticatedError(error)) {
    return (
      <GateFrame>
        <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />
      </GateFrame>
    );
  }

  return (
    <GateFrame>
      <Skeleton />
    </GateFrame>
  );
}
