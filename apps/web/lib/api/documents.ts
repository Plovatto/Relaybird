'use client';

import type { components } from '@relaybird/api-types';
import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { apiClient } from './client';
import { unwrap } from './unwrap';

type DocumentList = components['schemas']['DocumentListResponse'];

export type DocumentDetail = components['schemas']['Document'];
export type DocumentChunk = components['schemas']['DocumentChunkListResponse']['items'][number];
export type DocumentUpdate = components['schemas']['UpdateDocumentBody'];
export type DocumentSummary = DocumentList['items'][number];
export type DocumentStatus = DocumentSummary['status'];
export type DocumentSourceType = DocumentSummary['sourceType'];
export type DocumentErrorCode = NonNullable<DocumentSummary['errorCode']>;
export type DocumentUsage = components['schemas']['DocumentUsage'];

export const DOCUMENT_PAGE_SIZE = 20;
export const CHUNK_PAGE_SIZE = 20;

export const documentsKey = (orgId: string) => [orgId, 'documents'] as const;
const documentListsKey = (orgId: string) => [...documentsKey(orgId), 'list'] as const;
export const documentListKey = (orgId: string, search: string) =>
  [...documentListsKey(orgId), search] as const;
export const documentUsageKey = (orgId: string) => [...documentsKey(orgId), 'usage'] as const;
export const documentKey = (orgId: string, documentId: string) =>
  [...documentsKey(orgId), 'detail', documentId] as const;
export const documentChunksKey = (orgId: string, documentId: string) =>
  [...documentKey(orgId, documentId), 'chunks'] as const;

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

export function useDocument(orgId: string, documentId: string) {
  return useQuery({
    queryKey: documentKey(orgId, documentId),
    queryFn: async () =>
      unwrap(
        await apiClient.GET('/api/orgs/{orgId}/documents/{id}', {
          params: { path: { orgId, id: documentId } },
        }),
      ),
  });
}

export function useDocumentChunks(orgId: string, documentId: string) {
  return useInfiniteQuery({
    queryKey: documentChunksKey(orgId, documentId),
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) =>
      unwrap(
        await apiClient.GET('/api/orgs/{orgId}/documents/{id}/chunks', {
          params: {
            path: { orgId, id: documentId },
            query: { limit: CHUNK_PAGE_SIZE, ...(pageParam ? { cursor: pageParam } : {}) },
          },
        }),
      ),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useUpdateDocument(orgId: string, documentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: DocumentUpdate) =>
      unwrap(
        await apiClient.PATCH('/api/orgs/{orgId}/documents/{id}', {
          params: { path: { orgId, id: documentId } },
          body,
        }),
      ),
    onSuccess: (updated) => {
      queryClient.setQueryData(documentKey(orgId, documentId), updated);
      queryClient.setQueriesData<InfiniteData<DocumentList>>(
        { queryKey: documentListsKey(orgId) },
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.id === updated.id
                  ? { ...item, title: updated.title, isActive: updated.isActive }
                  : item,
              ),
            })),
          },
      );
    },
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
