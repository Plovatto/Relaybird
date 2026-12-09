'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { KeyboardEvent } from 'react';
import { RequirePermission } from '@/components/session/require-permission';
import { useCurrentOrg } from '@/components/session/session-context';
import { EmptyState } from '@/components/states/empty-state';
import { usePathname, useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { DocumentList } from './document-list';
import { UsageSummary } from './usage-summary';

const TABS = ['documents', 'faq'] as const;

type KnowledgeTab = (typeof TABS)[number];

function parseTab(value: string | null): KnowledgeTab {
  return TABS.find((tab) => tab === value) ?? 'documents';
}

const ARROW_STEPS: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 };

const tabId = (tab: KnowledgeTab) => `knowledge-tab-${tab}`;
const panelId = (tab: KnowledgeTab) => `knowledge-panel-${tab}`;

export function KnowledgePage() {
  const t = useTranslations('Knowledge');
  const currentOrg = useCurrentOrg();
  const router = useRouter();
  const pathname = usePathname();
  const activeTab = parseTab(useSearchParams().get('tab'));

  function selectTab(tab: KnowledgeTab) {
    router.replace(`${pathname}?tab=${tab}`);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const step = ARROW_STEPS[event.key];
    if (step === undefined) {
      return;
    }
    event.preventDefault();
    const next = TABS[(TABS.indexOf(activeTab) + step + TABS.length) % TABS.length] ?? activeTab;
    selectTab(next);
    document.getElementById(tabId(next))?.focus();
  }

  return (
    <RequirePermission permission="documents:read">
      <section aria-labelledby="knowledge-title" className="flex flex-col gap-4">
        <h1 id="knowledge-title" className="text-xl font-semibold">
          {t('title')}
        </h1>
        {currentOrg ? <UsageSummary orgId={currentOrg.organization.id} /> : null}
        <div role="tablist" aria-label={t('tabs')} className="border-border flex gap-1 border-b">
          {TABS.map((tab) => {
            const selected = tab === activeTab;

            return (
              <button
                key={tab}
                id={tabId(tab)}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={panelId(tab)}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectTab(tab)}
                onKeyDown={handleKeyDown}
                className={cn(
                  'focus-visible:ring-ring inline-flex min-h-11 items-center border-b-2 px-3 text-sm font-medium focus-visible:ring-2 focus-visible:outline-none',
                  selected
                    ? 'border-primary text-foreground'
                    : 'text-muted-foreground hover:text-foreground border-transparent',
                )}
              >
                {t(tab === 'documents' ? 'tabDocuments' : 'tabFaq')}
              </button>
            );
          })}
        </div>
        <div role="tabpanel" id={panelId(activeTab)} aria-labelledby={tabId(activeTab)}>
          {activeTab === 'faq' ? (
            <EmptyState
              title={t('faqPlaceholderTitle')}
              description={t('faqPlaceholderDescription')}
            />
          ) : null}
          {activeTab === 'documents' && currentOrg ? (
            <DocumentList organization={currentOrg.organization} />
          ) : null}
        </div>
      </section>
    </RequirePermission>
  );
}
