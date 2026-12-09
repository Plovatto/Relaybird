'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { controlClassName } from '@/components/team/control-class-name';
import { useDocumentChunks } from '@/lib/api/documents';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';

type DocumentChunksProps = Readonly<{
  orgId: string;
  documentId: string;
}>;

function ChunkList({ orgId, documentId }: DocumentChunksProps) {
  const t = useTranslations('DocumentDetail');
  const tList = useTranslations('Knowledge');
  const format = useFormatter();
  const getMessage = useApiErrorMessage();
  const { data, error, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useDocumentChunks(orgId, documentId);

  if (data) {
    const chunks = data.pages.flatMap((page) => page.items);

    if (chunks.length === 0) {
      return <EmptyState title={t('chunksEmpty')} />;
    }

    return (
      <>
        <ol className="flex flex-col gap-3">
          {chunks.map((chunk) => (
            <li key={chunk.id} className="border-border bg-card rounded-xl border p-4">
              <div className="text-muted-foreground flex flex-wrap justify-between gap-2 text-xs font-medium">
                <span>{t('chunkPosition', { position: format.number(chunk.position) })}</span>
                <span>{t('chunkTokens', { count: format.number(chunk.tokenCount) })}</span>
              </div>
              <p className="mt-2 max-w-prose text-sm leading-relaxed break-words whitespace-pre-wrap">
                {chunk.content}
              </p>
            </li>
          ))}
        </ol>
        {hasNextPage ? (
          <button
            type="button"
            onClick={() => void fetchNextPage()}
            disabled={isFetchingNextPage}
            className={`${controlClassName} self-center px-4 font-medium`}
          >
            {isFetchingNextPage ? tList('loadingMore') : tList('loadMore')}
          </button>
        ) : null}
      </>
    );
  }
  if (error) {
    return <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />;
  }
  return <Skeleton />;
}

export function DocumentChunks(props: DocumentChunksProps) {
  const t = useTranslations('DocumentDetail');

  return (
    <section aria-labelledby="document-chunks-title" className="flex flex-col gap-3">
      <h2 id="document-chunks-title" className="text-lg font-semibold">
        {t('chunksTitle')}
      </h2>
      <ChunkList {...props} />
    </section>
  );
}
