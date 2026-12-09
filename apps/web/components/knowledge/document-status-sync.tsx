'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useCurrentOrg } from '@/components/session/session-context';
import { applyDocumentStatus, findCachedDocumentTitle } from '@/lib/api/documents';
import { useRealtimeEvent } from '@/lib/realtime/use-realtime';

export function DocumentStatusSync() {
  const t = useTranslations('Knowledge.announcements');
  const queryClient = useQueryClient();
  const orgId = useCurrentOrg()?.organization.id;
  const [announcement, setAnnouncement] = useState('');

  useRealtimeEvent('document:status', (update) => {
    if (orgId === undefined) {
      return;
    }
    const title = findCachedDocumentTitle(queryClient, orgId, update.documentId);
    applyDocumentStatus(queryClient, orgId, update);
    if (title !== undefined && (update.status === 'ready' || update.status === 'failed')) {
      setAnnouncement(t(update.status, { title }));
    }
  });

  return (
    <div role="status" aria-live="polite" className="sr-only">
      {announcement}
    </div>
  );
}
