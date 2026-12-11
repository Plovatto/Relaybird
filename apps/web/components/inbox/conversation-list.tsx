'use client';

import { useNow, useTranslations } from 'next-intl';
import { LoadMoreButton } from '@/components/knowledge/load-more-button';
import { EmptyState } from '@/components/states/empty-state';
import { QueryFallback } from '@/components/states/query-fallback';
import { type InboxTab, useConversations } from '@/lib/api/conversations';
import { ConversationItem } from './conversation-item';

export const WAITING_TIME_REFRESH_MS = 30_000;

type ConversationListProps = Readonly<{
  orgId: string;
  tab: InboxTab;
  search: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
}>;

export function ConversationList({
  orgId,
  tab,
  search,
  selectedId,
  onSelect,
}: ConversationListProps) {
  const t = useTranslations('Inbox');
  const now = useNow({ updateInterval: WAITING_TIME_REFRESH_MS });
  const query = useConversations(orgId, tab, search);
  const { data, error, refetch } = query;

  if (!data) {
    return <QueryFallback error={error} refetch={refetch} />;
  }

  const conversations = data.pages.flatMap((page) => page.items);

  if (conversations.length === 0) {
    return search ? (
      <EmptyState title={t('noResultsTitle')} description={t('noResultsDescription')} />
    ) : (
      <EmptyState title={t(`empty.${tab}.title`)} description={t(`empty.${tab}.description`)} />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <ul
        aria-label={t(`tabs.${tab}`)}
        className="border-border divide-border divide-y rounded-xl border"
      >
        {conversations.map((conversation) => (
          <ConversationItem
            key={conversation.id}
            conversation={conversation}
            tab={tab}
            now={now}
            selected={conversation.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </ul>
      <LoadMoreButton pagination={query} />
    </div>
  );
}
