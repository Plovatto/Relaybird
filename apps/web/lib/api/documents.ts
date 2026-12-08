'use client';

import type { components } from '@relaybird/api-types';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import { unwrap } from './unwrap';

export type DocumentSummary = components['schemas']['DocumentListResponse']['items'][number];
export type DocumentStatus = DocumentSummary['status'];
export type DocumentSourceType = DocumentSummary['sourceType'];
export type DocumentErrorCode = NonNullable<DocumentSummary['errorCode']>;
export type DocumentUsage = components['schemas']['DocumentUsage'];

export const DOCUMENT_PAGE_SIZE = 20;

export const documentsKey = (orgId: string) => [orgId, 'documents'] as const;
export const documentListKey = (orgId: string, search: string) =>
  [...documentsKey(orgId), 'list', search] as const;
export const documentUsageKey = (orgId: string) => [...documentsKey(orgId), 'usage'] as const;

export function useDocuments(orgId: string, search: string) {
  return useInfiniteQuery({
    queryKey: documentListKey(orgId, search),
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) =>
      unwrap(
        await apiClient.GET('/api/orgs/{orgId}/documents', {
          params: {
            path: { orgId },
            query: {
              limit: DOCUMENT_PAGE_SIZE,
              ...(pageParam ? { cursor: pageParam } : {}),
              ...(search ? { q: search } : {}),
            },
          },
        }),
      ),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useDocumentUsage(orgId: string) {
  return useQuery({
    queryKey: documentUsageKey(orgId),
    queryFn: async () =>
      unwrap(
        await apiClient.GET('/api/orgs/{orgId}/documents/usage', { params: { path: { orgId } } }),
      ),
  });
}
