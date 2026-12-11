'use client';

import type { components, paths } from '@relaybird/api-types';
import {
  type InfiniteData,
  type QueryClient,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';
import type { RealtimeEventPayload } from '@/lib/realtime/events';
import { apiClient } from './client';
import { unwrap } from './unwrap';

type ConversationQuery = NonNullable<
  paths['/api/orgs/{orgId}/conversations']['get']['parameters']['query']
>;

export type ConversationSummary = components['schemas']['ConversationSummary'];
export type InboxTab = NonNullable<ConversationQuery['tab']>;
export type ConversationPage = components['schemas']['StaffConversationsResponse'];
export type ConversationCounts = components['schemas']['InboxCounts'];
export type ConversationUpsert = RealtimeEventPayload<'conversation:upsert'>;

export const INBOX_TABS: readonly InboxTab[] = ['queue', 'mine', 'all', 'closed'];
export const INBOX_PAGE_SIZE = 25;
export const MIN_SEARCH_LENGTH = 2;

export const conversationsKey = (orgId: string) => [orgId, 'conversations'] as const;
const conversationListsKey = (orgId: string) => [...conversationsKey(orgId), 'list'] as const;
const conversationListKey = (orgId: string, tab: InboxTab, search: string) =>
  [...conversationListsKey(orgId), tab, search] as const;
export const conversationCountsKey = (orgId: string) =>
  [...conversationsKey(orgId), 'counts'] as const;

export function useConversations(orgId: string, tab: InboxTab, search: string) {
  return useInfiniteQuery({
    queryKey: conversationListKey(orgId, tab, search),
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) =>
      unwrap(
        await apiClient.GET('/api/orgs/{orgId}/conversations', {
          params: {
            path: { orgId },
            query: {
              tab,
              limit: INBOX_PAGE_SIZE,
              cursor: pageParam,
              ...(search ? { q: search } : {}),
            },
          },
        }),
      ),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useConversationCounts(orgId: string) {
  return useQuery({
    queryKey: conversationCountsKey(orgId),
    queryFn: async () =>
      unwrap(
        await apiClient.GET('/api/orgs/{orgId}/conversations/counts', {
          params: { path: { orgId } },
        }),
      ),
  });
}

export const belongsToTab = (
  tab: InboxTab,
  { status, assignee }: Pick<ConversationSummary, 'status' | 'assignee'>,
  membershipId: string | undefined,
) => {
  switch (tab) {
    case 'queue':
      return status === 'waiting';
    case 'mine':
      return (
        status === 'assigned' &&
        membershipId !== undefined &&
        assignee?.membershipId === membershipId
      );
    case 'all':
      return status !== 'closed';
    case 'closed':
      return status === 'closed';
  }
};

const toTime = (value: string | null) => (value === null ? 0 : Date.parse(value));

const sortTime = (tab: InboxTab, item: ConversationSummary) => {
  switch (tab) {
    case 'queue':
      return toTime(item.handoffAt);
    case 'closed':
      return toTime(item.closedAt);
    default:
      return toTime(item.lastMessageAt);
  }
};

const isBefore = (tab: InboxTab, candidate: ConversationSummary, other: ConversationSummary) =>
  tab === 'queue'
    ? sortTime(tab, candidate) < sortTime(tab, other)
    : sortTime(tab, candidate) > sortTime(tab, other);

function placeInPages(
  tab: InboxTab,
  data: InfiniteData<ConversationPage, string | undefined>,
  item: ConversationSummary,
): InfiniteData<ConversationPage, string | undefined> {
  const lastIndex = data.pages.length - 1;
  const targetIndex = data.pages.findIndex((page) =>
    page.items.some((other) => isBefore(tab, item, other)),
  );
  const hasMore = data.pages[lastIndex]?.nextCursor !== null;
  if (lastIndex < 0 || (targetIndex === -1 && hasMore)) {
    return data;
  }
  const pageIndex = targetIndex === -1 ? lastIndex : targetIndex;

  return {
    ...data,
    pages: data.pages.map((page, index) => {
      if (index !== pageIndex) {
        return page;
      }
      const position = page.items.findIndex((other) => isBefore(tab, item, other));
      const items = [...page.items];
      items.splice(position === -1 ? items.length : position, 0, item);
      return { ...page, items };
    }),
  };
}

export function applyConversationUpsert(
  data: InfiniteData<ConversationPage, string | undefined>,
  tab: InboxTab,
  summary: ConversationSummary,
  membershipId: string | undefined,
) {
  const stripped = {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: page.items.filter((item) => item.id !== summary.id),
    })),
  };
  return belongsToTab(tab, summary, membershipId) ? placeInPages(tab, stripped, summary) : stripped;
}

export function syncConversationUpsert(
  queryClient: QueryClient,
  orgId: string,
  upsert: ConversationUpsert,
  membershipId: string | undefined,
) {
  const summary: ConversationSummary = upsert;
  void queryClient.invalidateQueries({
    queryKey: conversationListsKey(orgId),
    predicate: ({ queryKey }) => queryKey[4] !== '',
  });
  for (const tab of INBOX_TABS) {
    queryClient.setQueryData<InfiniteData<ConversationPage, string | undefined>>(
      conversationListKey(orgId, tab, ''),
      (data) => (data ? applyConversationUpsert(data, tab, summary, membershipId) : data),
    );
  }
}

export function refetchConversationCounts(queryClient: QueryClient, orgId: string) {
  return queryClient.invalidateQueries({ queryKey: conversationCountsKey(orgId) });
}
