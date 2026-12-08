'use client';

import type { components, paths } from '@relaybird/api-types';
import { useInfiniteQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import { unwrap } from './unwrap';

type AuditQuery = NonNullable<paths['/api/orgs/{orgId}/audit']['get']['parameters']['query']>;

export type AuditEvent = components['schemas']['AuditListResponse']['items'][number];
export type AuditEventType = NonNullable<AuditQuery['type']>;
export type AuditFilters = Readonly<{
  type?: AuditEventType | undefined;
  from?: string | undefined;
  to?: string | undefined;
}>;

export const auditKey = (orgId: string, filters: AuditFilters) =>
  [orgId, 'audit', filters] as const;

export function useAuditLog(orgId: string, filters: AuditFilters) {
  return useInfiniteQuery({
    queryKey: auditKey(orgId, filters),
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) =>
      unwrap(
        await apiClient.GET('/api/orgs/{orgId}/audit', {
          params: { path: { orgId }, query: { ...filters, cursor: pageParam } },
        }),
      ),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}
