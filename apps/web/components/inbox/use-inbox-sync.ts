'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useCurrentOrg } from '@/components/session/session-context';
import { refetchConversationCounts, syncConversationUpsert } from '@/lib/api/conversations';
import { useRealtimeEvent } from '@/lib/realtime/use-realtime';

export const COUNTS_REFETCH_DEBOUNCE_MS = 300;

export function useInboxSync() {
  const queryClient = useQueryClient();
  const currentOrg = useCurrentOrg();
  const orgId = currentOrg?.organization.id;
  const membershipId = currentOrg?.membershipId;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  useRealtimeEvent('conversation:upsert', (upsert) => {
    if (orgId === undefined) {
      return;
    }
    syncConversationUpsert(queryClient, orgId, upsert, membershipId);
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => void refetchConversationCounts(queryClient, orgId),
      COUNTS_REFETCH_DEBOUNCE_MS,
    );
  });
}
