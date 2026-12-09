'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { type Membership, useCan } from '@/components/session/session-context';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { controlClassName } from '@/components/team/control-class-name';
import { Link } from '@/i18n/navigation';
import { type DocumentSummary, useDocuments } from '@/lib/api/documents';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { DocumentActions } from './document-actions';
import { DocumentStatusBadge } from './document-status-badge';
import { DocumentUpload } from './document-upload';
import { LoadMoreButton } from './load-more-button';
import { useFormatBytes } from './use-format-bytes';

const SEARCH_DEBOUNCE_MS = 300;

const cellClassName = 'px-3 py-2 text-left align-middle';
const numericCellClassName = 'px-3 py-2 text-right align-middle tabular-nums';

type DocumentsTableProps = Readonly<{
  organization: Membership['organization'];
  documents: readonly DocumentSummary[];
}>;

function DocumentsTable({ organization, documents }: DocumentsTableProps) {
  const t = useTranslations('Knowledge');
  const format = useFormatter();
  const formatBytes = useFormatBytes();
  const canWrite = useCan('documents:write');

  return (
    <div className="border-border overflow-x-auto rounded-xl border">
      <table className="w-full text-sm">
        <caption className="sr-only">{t('caption')}</caption>
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th scope="col" className={cellClassName}>
              {t('columns.title')}
            </th>
            <th scope="col" className={cellClassName}>
              {t('columns.type')}
            </th>
            <th scope="col" className={cellClassName}>
              {t('columns.size')}
            </th>
            <th scope="col" className={cellClassName}>
              {t('columns.status')}
            </th>
            <th scope="col" className={cellClassName}>
              {t('columns.chunks')}
            </th>
            <th scope="col" className={numericCellClassName}>
              {t('columns.citations')}
            </th>
            <th scope="col" className={cellClassName}>
              {t('columns.added')}
            </th>
            <th scope="col" className={cellClassName}>
              {t('columns.uploader')}
            </th>
            {canWrite ? (
              <th scope="col" className={cellClassName}>
                <span className="sr-only">{t('actions.column')}</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {documents.map((document) => (
            <tr key={document.id} className="border-border border-t">
              <th scope="row" className={`${cellClassName} font-medium`}>
                <Link
                  href={`/app/knowledge/${document.id}`}
                  className="focus-visible:ring-ring rounded-sm underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:outline-none"
                >
                  {document.title}
                </Link>
                {document.isActive ? null : (
                  <span className="bg-muted text-muted-foreground ml-2 rounded-full px-2 py-0.5 text-xs font-medium">
                    {t('inactive')}
                  </span>
                )}
              </th>
              <td className={cellClassName}>{t(`sourceTypes.${document.sourceType}`)}</td>
              <td className={cellClassName}>{formatBytes(document.sizeBytes)}</td>
              <td className={cellClassName}>
                <DocumentStatusBadge
                  status={document.status}
                  progress={document.progress}
                  errorCode={document.errorCode}
                />
              </td>
              <td className={cellClassName}>{format.number(document.chunkCount)}</td>
              <td className={numericCellClassName}>
                {t('citationCount', { count: document.citationCount })}
              </td>
              <td className={cellClassName}>
                {format.dateTime(new Date(document.createdAt), {
                  dateStyle: 'medium',
                  timeZone: organization.timezone,
                })}
              </td>
              <td className={cellClassName}>{document.createdBy?.name ?? t('exMember')}</td>
              {canWrite ? (
                <td className={cellClassName}>
                  <DocumentActions orgId={organization.id} document={document} />
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type DocumentResultsProps = Readonly<{
  organization: Membership['organization'];
  search: string;
}>;

function DocumentResults({ organization, search }: DocumentResultsProps) {
  const t = useTranslations('Knowledge');
  const getMessage = useApiErrorMessage();
  const canWrite = useCan('documents:write');
  const { data, error, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = useDocuments(
    organization.id,
    search,
  );

  if (data) {
    const documents = data.pages.flatMap((page) => page.items);

    if (documents.length === 0) {
      if (search) {
        return <EmptyState title={t('noResultsTitle')} description={t('noResultsDescription')} />;
      }
      return (
        <EmptyState
          title={t('emptyTitle')}
          description={t(canWrite ? 'emptyWriterDescription' : 'emptyAgentDescription')}
        />
      );
    }

    return (
      <>
        <DocumentsTable organization={organization} documents={documents} />
        <LoadMoreButton
          hasNextPage={hasNextPage}
          loading={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        />
      </>
    );
  }
  if (error) {
    return <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />;
  }
  return <Skeleton />;
}

export function DocumentList({
  organization,
}: Readonly<{ organization: Membership['organization'] }>) {
  const t = useTranslations('Knowledge');
  const canWrite = useCan('documents:write');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim(), SEARCH_DEBOUNCE_MS);

  return (
    <div className="flex flex-col gap-4">
      {canWrite ? <DocumentUpload orgId={organization.id} /> : null}
      <input
        type="search"
        aria-label={t('searchLabel')}
        placeholder={t('searchPlaceholder')}
        value={searchInput}
        onChange={(event) => setSearchInput(event.target.value)}
        className={`${controlClassName} w-full max-w-sm`}
      />
      <DocumentResults organization={organization} search={search} />
    </div>
  );
}
