'use client';

import { useSearchParams } from 'next/navigation';
import { usePathname, useRouter } from '@/i18n/navigation';
import { INBOX_TABS, type InboxTab, MIN_SEARCH_LENGTH } from '@/lib/api/conversations';

export const DEFAULT_TAB: InboxTab = 'queue';

type UrlChanges = Readonly<{ tab?: InboxTab; q?: string; c?: string | null }>;

export function useInboxUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const tab = INBOX_TABS.find((value) => value === params.get('tab')) ?? DEFAULT_TAB;
  const query = params.get('q') ?? '';
  const search = query.trim().length >= MIN_SEARCH_LENGTH ? query.trim() : '';
  const conversationId = params.get('c');

  function update(changes: UrlChanges, mode: 'push' | 'replace' = 'replace') {
    const next = new URLSearchParams(params.toString());
    if (changes.tab !== undefined) {
      next.set('tab', changes.tab);
      next.delete('c');
    }
    if (changes.q !== undefined) {
      if (changes.q) {
        next.set('q', changes.q);
      } else {
        next.delete('q');
      }
    }
    if (changes.c !== undefined) {
      if (changes.c === null) {
        next.delete('c');
      } else {
        next.set('c', changes.c);
      }
    }
    const queryString = next.toString();
    router[mode](queryString ? `${pathname}?${queryString}` : pathname);
  }

  return {
    tab,
    query,
    search,
    conversationId,
    selectTab: (value: InboxTab) => update({ tab: value }),
    setQuery: (value: string) => update({ q: value }),
    selectConversation: (id: string) => update({ c: id }, 'push'),
    clearConversation: () => update({ c: null }),
  };
}
