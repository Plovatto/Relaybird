'use client';

import type { components } from '@relaybird/api-types';
import { type QueryClient, useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import { unwrap } from './unwrap';

type PresenceList = components['schemas']['PresenceListResponse'];
type PresenceMember = PresenceList['items'][number];
export type PresenceStatus = PresenceMember['status'];

export const presenceKey = (orgId: string) => [orgId, 'presence'] as const;

export function usePresence(orgId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: presenceKey(orgId ?? ''),
    enabled: enabled && orgId !== undefined,
    queryFn: async () =>
      unwrap(
        await apiClient.GET('/api/orgs/{orgId}/presence', {
          params: { path: { orgId: orgId ?? '' } },
        }),
      ),
  });
}

export function applyPresenceUpdate(
  queryClient: QueryClient,
  orgId: string,
  update: Readonly<{ membershipId: string; status: PresenceStatus }>,
): void {
  const current = queryClient.getQueryData<PresenceList>(presenceKey(orgId));
  if (current?.items.some((item) => item.membershipId === update.membershipId) !== true) {
    queryClient.invalidateQueries({ queryKey: presenceKey(orgId) });
    return;
  }
  queryClient.setQueryData<PresenceList>(presenceKey(orgId), {
    items: current.items.map((item) =>
      item.membershipId === update.membershipId ? { ...item, status: update.status } : item,
    ),
  });
}
