'use client';

import type { components } from '@relaybird/api-types';
import {
  type InfiniteData,
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { RealtimeEventPayload } from '@/lib/realtime/events';
import { useRealtimeStatus } from '@/lib/realtime/use-realtime';
import { apiClient } from './client';
import { unwrap, unwrapEmpty } from './unwrap';

type DocumentList = components['schemas']['DocumentListResponse'];

export type DocumentDetail = components['schemas']['Document'];
export type DocumentChunk = components['schemas']['DocumentChunkListResponse']['items'][number];
export type DocumentUpdate = components['schemas']['UpdateDocumentBody'];
export type DocumentSummary = DocumentList['items'][number];
export type DocumentStatus = DocumentSummary['status'];
export type DocumentSourceType = DocumentSummary['sourceType'];
export type DocumentErrorCode = NonNullable<DocumentSummary['errorCode']>;
export type DocumentUsage = components['schemas']['DocumentUsage'];

export type DocumentStatusUpdate = RealtimeEventPayload<'document:status'>;

export const DOCUMENT_PAGE_SIZE = 20;
export const CHUNK_PAGE_SIZE = 20;
export const PENDING_POLL_INTERVAL_MS = 5000;

const PENDING_STATUSES: readonly DocumentStatus[] = ['queued', 'processing'];
const REPLACEABLE_SOURCE_TYPES: readonly DocumentSourceType[] = ['pdf', 'docx', 'txt', 'md'];

const isPending = ({ status }: Pick<DocumentSummary, 'status'>) =>
  PENDING_STATUSES.includes(status);

export const canReprocessDocument = ({
  status,
  sourceType,
}: Pick<DocumentSummary, 'status' | 'sourceType'>) =>
  status === 'failed' || (status === 'ready' && sourceType === 'url');

export const canReplaceDocument = ({ sourceType }: Pick<DocumentSummary, 'sourceType'>) =>
  REPLACEABLE_SOURCE_TYPES.includes(sourceType);

function multipartFile(file: File) {
  const form = new FormData();
  form.append('file', file);
  return { body: { file: file.name }, bodySerializer: () => form };
}

export const documentsKey = (orgId: string) => [orgId, 'documents'] as const;
export const documentListsKey = (orgId: string) => [...documentsKey(orgId), 'list'] as const;
export const documentListKey = (orgId: string, search: string) =>
  [...documentListsKey(orgId), search] as const;
export const documentUsageKey = (orgId: string) => [...documentsKey(orgId), 'usage'] as const;
export const documentKey = (orgId: string, documentId: string) =>
  [...documentsKey(orgId), 'detail', documentId] as const;
export const documentChunksKey = (orgId: string, documentId: string) =>
  [...documentKey(orgId, documentId), 'chunks'] as const;

function usePendingRefetchInterval<TData>(hasPending: (data: TData) => boolean) {
  const disconnected = useRealtimeStatus() === 'disconnected';

  return ({ state }: Readonly<{ state: Readonly<{ data: TData | undefined }> }>) =>
    disconnected && state.data !== undefined && hasPending(state.data)
      ? PENDING_POLL_INTERVAL_MS
      : false;
}

export function useDocuments(orgId: string, search: string) {
  const refetchInterval = usePendingRefetchInterval<InfiniteData<DocumentList>>((data) =>
    data.pages.some((page) => page.items.some(isPending)),
  );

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
    refetchInterval,
  });
}

export function useDocument(orgId: string, documentId: string) {
  const refetchInterval = usePendingRefetchInterval<DocumentDetail>(isPending);

  return useQuery({
    queryKey: documentKey(orgId, documentId),
    queryFn: async () =>
      unwrap(
        await apiClient.GET('/api/orgs/{orgId}/documents/{id}', {
          params: { path: { orgId, id: documentId } },
        }),
      ),
    refetchInterval,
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
      patchDocumentInLists(queryClient, orgId, updated.id, {
        title: updated.title,
        isActive: updated.isActive,
      });
    },
  });
}

function useRefreshAfterImport(orgId: string) {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: documentListsKey(orgId) }),
      queryClient.invalidateQueries({ queryKey: documentUsageKey(orgId) }),
    ]);
}

export function useUploadDocument(orgId: string) {
  return useMutation({
    mutationFn: async (file: File) =>
      unwrap(
        await apiClient.POST('/api/orgs/{orgId}/documents', {
          params: { path: { orgId } },
          ...multipartFile(file),
        }),
      ),
    onSuccess: useRefreshAfterImport(orgId),
  });
}

export function useImportFaqCsv(orgId: string) {
  return useMutation({
    mutationFn: async (file: File) =>
      unwrap(
        await apiClient.POST('/api/orgs/{orgId}/documents/faq-csv', {
          params: { path: { orgId } },
          ...multipartFile(file),
        }),
      ),
    onSuccess: useRefreshAfterImport(orgId),
  });
}

export function useImportUrl(orgId: string) {
  return useMutation({
    mutationFn: async (url: string) =>
      unwrap(
        await apiClient.POST('/api/orgs/{orgId}/documents/url', {
          params: { path: { orgId } },
          body: { url },
        }),
      ),
    onSuccess: useRefreshAfterImport(orgId),
  });
}

export function useReprocessDocument(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (documentId: string) =>
      unwrap(
        await apiClient.POST('/api/orgs/{orgId}/documents/{id}/reprocess', {
          params: { path: { orgId, id: documentId } },
        }),
      ),
    onSuccess: (document) => applyQueuedDocument(queryClient, orgId, document),
  });
}

export function useReplaceDocumentFile(orgId: string, documentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) =>
      unwrap(
        await apiClient.PUT('/api/orgs/{orgId}/documents/{id}/file', {
          params: { path: { orgId, id: documentId } },
          ...multipartFile(file),
        }),
      ),
    onSuccess: (document) => {
      applyQueuedDocument(queryClient, orgId, document);
      return queryClient.invalidateQueries({ queryKey: documentUsageKey(orgId) });
    },
  });
}

export function useDeleteDocument(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (documentId: string) =>
      unwrapEmpty(
        await apiClient.DELETE('/api/orgs/{orgId}/documents/{id}', {
          params: { path: { orgId, id: documentId } },
        }),
      ),
    onSuccess: (_result, documentId) => {
      removeDocumentFromLists(queryClient, orgId, documentId);
      queryClient.removeQueries({ queryKey: documentKey(orgId, documentId) });
      return queryClient.invalidateQueries({ queryKey: documentUsageKey(orgId) });
    },
  });
}

type DocumentListPatch = Partial<
  Pick<
    DocumentSummary,
    'title' | 'isActive' | 'status' | 'progress' | 'errorCode' | 'sizeBytes' | 'sourceType'
  >
>;

function listedDocuments(queryClient: QueryClient, orgId: string): DocumentSummary[] {
  return queryClient
    .getQueriesData<InfiniteData<DocumentList>>({ queryKey: documentListsKey(orgId) })
    .flatMap(([, data]) => data?.pages.flatMap((page) => page.items) ?? []);
}

function patchDocumentInLists(
  queryClient: QueryClient,
  orgId: string,
  documentId: string,
  patch: DocumentListPatch,
): boolean {
  const listed = listedDocuments(queryClient, orgId).some((item) => item.id === documentId);
  if (listed) {
    queryClient.setQueriesData<InfiniteData<DocumentList>>(
      { queryKey: documentListsKey(orgId) },
      (data) =>
        data && {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.map((item) =>
              item.id === documentId ? { ...item, ...patch } : item,
            ),
          })),
        },
    );
  }
  return listed;
}

function removeDocumentFromLists(queryClient: QueryClient, orgId: string, documentId: string) {
  queryClient.setQueriesData<InfiniteData<DocumentList>>(
    { queryKey: documentListsKey(orgId) },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          items: page.items.filter((item) => item.id !== documentId),
        })),
      },
  );
}

function applyQueuedDocument(queryClient: QueryClient, orgId: string, document: DocumentDetail) {
  queryClient.setQueryData(documentKey(orgId, document.id), document);
  patchDocumentInLists(queryClient, orgId, document.id, {
    status: document.status,
    progress: document.progress,
    errorCode: document.errorCode,
    sizeBytes: document.sizeBytes,
    sourceType: document.sourceType,
  });
}

export function findCachedDocumentTitle(
  queryClient: QueryClient,
  orgId: string,
  documentId: string,
): string | undefined {
  return (
    queryClient.getQueryData<DocumentDetail>(documentKey(orgId, documentId))?.title ??
    listedDocuments(queryClient, orgId).find((item) => item.id === documentId)?.title
  );
}

export function applyDocumentStatus(
  queryClient: QueryClient,
  orgId: string,
  { documentId, status, progress, errorCode }: DocumentStatusUpdate,
): void {
  const patch = { status, progress, errorCode };
  const detailKey = documentKey(orgId, documentId);
  const hasDetail = queryClient.getQueryData<DocumentDetail>(detailKey) !== undefined;

  queryClient.setQueryData<DocumentDetail>(
    detailKey,
    (detail) => detail && { ...detail, ...patch },
  );
  const inLists = patchDocumentInLists(queryClient, orgId, documentId, patch);

  if (!inLists && !hasDetail) {
    void queryClient.invalidateQueries({ queryKey: documentListsKey(orgId) });
  }
  if (status === 'ready') {
    void queryClient.invalidateQueries({ queryKey: detailKey });
    void queryClient.invalidateQueries({ queryKey: documentListsKey(orgId) });
    void queryClient.invalidateQueries({ queryKey: documentUsageKey(orgId) });
  }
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
