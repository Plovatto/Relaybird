'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';
import { createQueryClient, subscribeToUnauthenticated } from '@/lib/api/query-client';

type QueryProviderProps = Readonly<{
  children: ReactNode;
  onUnauthenticated?: () => void;
}>;

export function QueryProvider({ children, onUnauthenticated }: QueryProviderProps) {
  const [queryClient] = useState(createQueryClient);

  useEffect(() => {
    if (onUnauthenticated === undefined) {
      return;
    }
    return subscribeToUnauthenticated(queryClient, onUnauthenticated);
  }, [queryClient, onUnauthenticated]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
