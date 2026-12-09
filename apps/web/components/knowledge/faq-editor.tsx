'use client';

import { useTranslations } from 'next-intl';
import { type Membership, useCan } from '@/components/session/session-context';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { type FaqEntry, useFaqEntries } from '@/lib/api/faq';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { LoadMoreButton } from './load-more-button';

type FaqEntriesProps = Readonly<{
  entries: readonly FaqEntry[];
}>;

function FaqEntries({ entries }: FaqEntriesProps) {
  const t = useTranslations('Knowledge.faq');

  return (
    <ol aria-label={t('listLabel')} className="flex flex-col gap-3">
      {entries.map((entry) => (
        <li key={entry.id} className="border-border bg-card rounded-xl border p-4">
          <p className="text-sm font-semibold break-words whitespace-pre-wrap">{entry.question}</p>
          <p className="text-muted-foreground mt-2 max-w-prose text-sm leading-relaxed break-words whitespace-pre-wrap">
            {entry.answer}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function FaqEditor({ organization }: Readonly<{ organization: Membership['organization'] }>) {
  const t = useTranslations('Knowledge.faq');
  const getMessage = useApiErrorMessage();
  const canWrite = useCan('documents:write');
  const { data, error, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = useFaqEntries(
    organization.id,
  );

  if (data) {
    const entries = data.pages.flatMap((page) => page.items);

    if (entries.length === 0) {
      return (
        <EmptyState
          title={t('emptyTitle')}
          description={t(canWrite ? 'emptyWriterDescription' : 'emptyAgentDescription')}
        />
      );
    }

    return (
      <div className="flex flex-col gap-4">
        <FaqEntries entries={entries} />
        <LoadMoreButton
          hasNextPage={hasNextPage}
          loading={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        />
      </div>
    );
  }
  if (error) {
    return <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />;
  }
  return <Skeleton />;
}
