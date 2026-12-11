'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { LuUser, LuUserCheck } from 'react-icons/lu';
import { Pill } from '@/components/states/pill';
import { cn } from '@/lib/cn';
import type { ConversationSummary, InboxTab } from '@/lib/api/conversations';

type ConversationItemProps = Readonly<{
  conversation: ConversationSummary;
  tab: InboxTab;
  now: Date;
  selected: boolean;
  onSelect: (id: string) => void;
}>;

const waitingSince = (conversation: ConversationSummary, tab: InboxTab) =>
  tab === 'queue' && conversation.handoffAt !== null
    ? conversation.handoffAt
    : conversation.lastMessageAt;

export function ConversationItem({
  conversation,
  tab,
  now,
  selected,
  onSelect,
}: ConversationItemProps) {
  const t = useTranslations('Inbox.item');
  const format = useFormatter();
  const { visitor, assignee, lastMessage } = conversation;
  const ContactIcon = visitor.hasContact ? LuUserCheck : LuUser;

  return (
    <li>
      <button
        type="button"
        aria-current={selected ? 'true' : undefined}
        onClick={() => onSelect(conversation.id)}
        className={cn(
          'focus-visible:ring-ring flex min-h-11 w-full flex-col gap-1 px-3 py-3 text-start focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset',
          selected ? 'bg-primary/10' : 'hover:bg-muted',
        )}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2">
            <ContactIcon aria-hidden="true" className="text-muted-foreground size-4 shrink-0" />
            <span className="sr-only">{t(visitor.hasContact ? 'hasContact' : 'noContact')}</span>
            <span className="truncate text-sm font-medium">
              {visitor.name ?? t('anonymousVisitor')}
            </span>
          </span>
          <span className="text-muted-foreground shrink-0 text-xs">
            {format.relativeTime(new Date(waitingSince(conversation, tab)), now)}
          </span>
        </span>
        <span className="text-muted-foreground line-clamp-2 text-sm break-words">
          {lastMessage?.preview ?? t('noMessages')}
        </span>
        <span className="flex flex-wrap items-center gap-2">
          <Pill tone="neutral">{t(`locale.${conversation.locale}`)}</Pill>
          {assignee ? (
            <span className="text-muted-foreground truncate text-xs">
              {t('assignedTo', { name: assignee.displayName })}
            </span>
          ) : null}
        </span>
      </button>
    </li>
  );
}
