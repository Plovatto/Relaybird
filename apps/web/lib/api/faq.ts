'use client';

import type { components } from '@relaybird/api-types';
import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { apiClient } from './client';
import { documentsKey } from './documents';
import { unwrap, unwrapEmpty } from './unwrap';

type FaqList = components['schemas']['FaqListResponse'];

export type FaqEntry = components['schemas']['FaqEntry'];
export type FaqEntryInput = components['schemas']['CreateFaqEntryBody'];
export type FaqEntryUpdate = components['schemas']['UpdateFaqEntryBody'];

export const FAQ_PAGE_SIZE = 20;

export const faqKey = (orgId: string) => [orgId, 'faq'] as const;
export const faqListKey = (orgId: string) => [...faqKey(orgId), 'list'] as const;

function mapItems(
  data: InfiniteData<FaqList> | undefined,
  map: (items: FaqEntry[]) => FaqEntry[],
): InfiniteData<FaqList> | undefined {
  return (
    data && {
      ...data,
      pages: data.pages.map((page) => ({ ...page, items: map(page.items) })),
    }
  );
}

export function useFaqEntries(orgId: string) {
  return useInfiniteQuery({
    queryKey: faqListKey(orgId),
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) =>
      unwrap(
        await apiClient.GET('/api/orgs/{orgId}/faq', {
          params: {
            path: { orgId },
            query: { limit: FAQ_PAGE_SIZE, ...(pageParam ? { cursor: pageParam } : {}) },
          },
        }),
      ),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useCreateFaqEntry(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: FaqEntryInput) =>
      unwrap(await apiClient.POST('/api/orgs/{orgId}/faq', { params: { path: { orgId } }, body })),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: faqListKey(orgId) }),
        queryClient.invalidateQueries({ queryKey: documentsKey(orgId) }),
      ]),
  });
}

export function useUpdateFaqEntry(orgId: string, entryId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: FaqEntryUpdate) =>
      unwrap(
        await apiClient.PATCH('/api/orgs/{orgId}/faq/{id}', {
          params: { path: { orgId, id: entryId } },
          body,
        }),
      ),
    onSuccess: (updated) => {
      queryClient.setQueriesData<InfiniteData<FaqList>>({ queryKey: faqListKey(orgId) }, (data) =>
        mapItems(data, (items) => items.map((item) => (item.id === updated.id ? updated : item))),
      );
      return queryClient.invalidateQueries({ queryKey: documentsKey(orgId) });
    },
  });
}

export function useDeleteFaqEntry(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (entryId: string) =>
      unwrapEmpty(
        await apiClient.DELETE('/api/orgs/{orgId}/faq/{id}', {
          params: { path: { orgId, id: entryId } },
        }),
      ),
    onSuccess: (_result, entryId) => {
      queryClient.setQueriesData<InfiniteData<FaqList>>({ queryKey: faqListKey(orgId) }, (data) =>
        mapItems(data, (items) => items.filter((item) => item.id !== entryId)),
      );
      return queryClient.invalidateQueries({ queryKey: documentsKey(orgId) });
    },
  });
}
