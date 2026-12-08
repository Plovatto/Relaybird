import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell/app-shell';
import { QueryProvider } from '@/components/providers/query-provider';

export default function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <QueryProvider>
      <AppShell>{children}</AppShell>
    </QueryProvider>
  );
}
