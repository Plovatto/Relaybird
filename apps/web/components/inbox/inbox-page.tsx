'use client';

import { useTranslations } from 'next-intl';
import { PageHeader } from '@/components/layout/page-header';
import { RequirePermission } from '@/components/session/require-permission';
import { useCurrentOrg } from '@/components/session/session-context';
import { useConversationCounts } from '@/lib/api/conversations';
import { cn } from '@/lib/cn';
import { ConversationList } from './conversation-list';
import { ConversationPane } from './conversation-pane';
import { INBOX_PANEL_ID, inboxTabId, InboxTabs } from './inbox-tabs';
import { InboxSearch } from './inbox-search';
import { useInboxSync } from './use-inbox-sync';
import { useInboxUrlState } from './use-inbox-url-state';

function InboxContent({ orgId }: Readonly<{ orgId: string }>) {
  const t = useTranslations('Inbox');
  const url = useInboxUrlState();
  const counts = useConversationCounts(orgId);
  const hasSelection = url.conversationId !== null;
  useInboxSync();

  return (
    <section aria-labelledby="inbox-title" className="flex flex-col gap-4">
      <PageHeader titleId="inbox-title" title={t('title')} description={t('description')} />
      <div className="grid gap-4 md:grid-cols-[minmax(18rem,26rem)_1fr]">
        <div className={cn('flex-col gap-3', hasSelection ? 'hidden md:flex' : 'flex')}>
          <InboxSearch query={url.query} onChange={url.setQuery} />
          <InboxTabs activeTab={url.tab} counts={counts.data} onSelect={url.selectTab} />
          <div role="tabpanel" id={INBOX_PANEL_ID} aria-labelledby={inboxTabId(url.tab)}>
            <ConversationList
              orgId={orgId}
              tab={url.tab}
              search={url.search}
              selectedId={url.conversationId}
              onSelect={url.selectConversation}
            />
          </div>
        </div>
        <div className={cn(hasSelection ? 'block' : 'hidden md:block')}>
          <ConversationPane hasSelection={hasSelection} onBack={url.clearConversation} />
        </div>
      </div>
    </section>
  );
}

export function InboxPage() {
  const currentOrg = useCurrentOrg();

  return (
    <RequirePermission permission="conversations:read">
      {currentOrg ? <InboxContent orgId={currentOrg.organization.id} /> : null}
    </RequirePermission>
  );
}
