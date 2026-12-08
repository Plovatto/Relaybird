import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell/app-shell';
import { DocumentStatusSync } from '@/components/knowledge/document-status-sync';
import { RealtimeProvider } from '@/components/realtime/realtime-provider';
import { SessionGate } from '@/components/session/session-gate';
import { SessionQueryProvider } from '@/components/session/session-query-provider';
import { ProfileThemeSync } from '@/components/theme/profile-theme-sync';

export default function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <SessionQueryProvider>
      <SessionGate>
        <ProfileThemeSync />
        <RealtimeProvider>
          <DocumentStatusSync />
          <AppShell>{children}</AppShell>
        </RealtimeProvider>
      </SessionGate>
    </SessionQueryProvider>
  );
}
