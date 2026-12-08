import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell/app-shell';
import { RealtimeProvider } from '@/components/realtime/realtime-provider';
import { SessionGate } from '@/components/session/session-gate';
import { SessionQueryProvider } from '@/components/session/session-query-provider';

export default function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <SessionQueryProvider>
      <SessionGate>
        <RealtimeProvider>
          <AppShell>{children}</AppShell>
        </RealtimeProvider>
      </SessionGate>
    </SessionQueryProvider>
  );
}
