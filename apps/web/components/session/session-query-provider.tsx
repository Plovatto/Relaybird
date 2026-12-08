'use client';

import type { ReactNode } from 'react';
import { QueryProvider } from '@/components/providers/query-provider';
import { usePathname, useRouter } from '@/i18n/navigation';
import { getLoginPath } from '@/lib/navigation/safe-next';

export function SessionQueryProvider({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <QueryProvider onUnauthenticated={() => router.replace(getLoginPath(pathname))}>
      {children}
    </QueryProvider>
  );
}
