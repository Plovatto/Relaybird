'use client';

import { useFormatter, useTranslations } from 'next-intl';
import type { KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';
import { type ConversationCounts, INBOX_TABS, type InboxTab } from '@/lib/api/conversations';

const ARROW_STEPS: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 };

export const inboxTabId = (tab: InboxTab) => `inbox-tab-${tab}`;
export const INBOX_PANEL_ID = 'inbox-panel';

type InboxTabsProps = Readonly<{
  activeTab: InboxTab;
  counts: ConversationCounts | undefined;
  onSelect: (tab: InboxTab) => void;
}>;

export function InboxTabs({ activeTab, counts, onSelect }: InboxTabsProps) {
  const t = useTranslations('Inbox');
  const format = useFormatter();

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const step = ARROW_STEPS[event.key];
    if (step === undefined) {
      return;
    }
    event.preventDefault();
    const next =
      INBOX_TABS[(INBOX_TABS.indexOf(activeTab) + step + INBOX_TABS.length) % INBOX_TABS.length] ??
      activeTab;
    onSelect(next);
    document.getElementById(inboxTabId(next))?.focus();
  }

  return (
    <div role="tablist" aria-label={t('tabs.label')} className="border-border flex gap-1 border-b">
      {INBOX_TABS.map((tab) => {
        const selected = tab === activeTab;
        const count = counts?.[tab];
        const name = t(`tabs.${tab}`);

        return (
          <button
            key={tab}
            id={inboxTabId(tab)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={INBOX_PANEL_ID}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(tab)}
            onKeyDown={handleKeyDown}
            className={cn(
              'focus-visible:ring-ring inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-medium focus-visible:ring-2 focus-visible:outline-none',
              selected
                ? 'border-primary text-foreground'
                : 'text-muted-foreground hover:text-foreground border-transparent',
            )}
          >
            {name}
            {count === undefined ? null : (
              <>
                <span className="sr-only">{t('tabs.countSuffix', { count })}</span>
                <span
                  aria-hidden="true"
                  className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs tabular-nums"
                >
                  {format.number(count)}
                </span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
