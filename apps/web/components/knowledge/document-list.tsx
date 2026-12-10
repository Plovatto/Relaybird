'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { LuSearch } from 'react-icons/lu';
import { Pill } from '@/components/playground/pill';
import { type Membership, useCan } from '@/components/session/session-context';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { controlClassName } from '@/components/team/control-class-name';
import { Link } from '@/i18n/navigation';
import { type DocumentSummary, useDocuments } from '@/lib/api/documents';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { cn } from '@/lib/cn';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { DocumentActions } from './document-actions';
import { DocumentStatusBadge } from './document-status-badge';
import { DocumentUpload } from './document-upload';
import { LoadMoreButton } from './load-more-button';
import { useFormatBytes } from './use-format-bytes';

const SEARCH_DEBOUNCE_MS = 300;

const cellClassName = 'px-3 py-2 text-left align-middle @3xl:px-2.5';
const numericCellClassName = 'px-3 py-2 text-right align-middle tabular-nums @3xl:px-2.5';
const stickyActionsClassName =
  '@3xl:sticky @3xl:end-0 @3xl:z-10 @3xl:focus-within:z-20 @3xl:border-s @3xl:border-border @3xl:bg-card';
const labelledCellClassName =
  '@max-3xl:order-3 @max-3xl:flex @max-3xl:flex-col @max-3xl:gap-0.5 @max-3xl:p-0 @max-3xl:text-left @max-3xl:before:text-muted-foreground @max-3xl:before:text-xs @max-3xl:before:font-medium @max-3xl:before:content-[attr(data-label)]';

type DocumentCellProps = Readonly<{
  label: string;
  numeric?: boolean;
  wrap?: boolean;
  children: ReactNode;
}>;

function DocumentCell({ label, numeric = false, wrap = false, children }: DocumentCellProps) {
  return (
    <td
      data-label={label}
      className={cn(
        numeric ? numericCellClassName : cellClassName,
        labelledCellClassName,
        !wrap && '@3xl:whitespace-nowrap',
      )}
    >
      {children}
    </td>
  );
}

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
    <div className="@container">
      <div className="border-border @3xl:overflow-x-auto @3xl:rounded-xl @3xl:border">
        <table className="w-full text-sm @max-3xl:block">
          <caption className="sr-only">{t('caption')}</caption>
          <thead className="bg-muted text-muted-foreground @max-3xl:sr-only">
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
                <th
                  scope="col"
                  className={cn(cellClassName, stickyActionsClassName, '@3xl:bg-muted')}
                >
                  <span className="sr-only">{t('actions.column')}</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="@max-3xl:flex @max-3xl:flex-col @max-3xl:gap-3">
            {documents.map((document) => (
              <tr
                key={document.id}
                className="border-border @max-3xl:bg-card border-t @max-3xl:relative @max-3xl:grid @max-3xl:grid-cols-2 @max-3xl:gap-x-4 @max-3xl:@xl:grid-cols-3 @max-3xl:gap-y-3 @max-3xl:rounded-xl @max-3xl:border @max-3xl:p-4"
              >
                <th
                  scope="row"
                  className={cn(
                    cellClassName,
                    'font-medium @max-3xl:order-1 @max-3xl:col-span-full @max-3xl:p-0 @3xl:max-w-48 @5xl:max-w-72',
                    canWrite && '@max-3xl:pe-10',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/app/knowledge/${document.id}`}
                      title={document.title}
                      className="focus-visible:ring-ring min-w-0 rounded-sm py-0.5 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:outline-none @3xl:truncate @max-3xl:line-clamp-2 @max-3xl:break-words"
                    >
                      {document.title}
                    </Link>
                    {document.isActive ? null : <Pill tone="neutral">{t('inactive')}</Pill>}
                  </div>
                </th>
                <DocumentCell label={t('columns.type')} wrap>
                  {t(`sourceTypes.${document.sourceType}`)}
                </DocumentCell>
                <DocumentCell label={t('columns.size')}>
                  {formatBytes(document.sizeBytes)}
                </DocumentCell>
                <td
                  className={cn(
                    cellClassName,
                    '@max-3xl:order-2 @max-3xl:col-span-full @max-3xl:p-0',
                  )}
                >
                  <DocumentStatusBadge
                    status={document.status}
                    progress={document.progress}
                    errorCode={document.errorCode}
                  />
                </td>
                <DocumentCell label={t('columns.chunks')}>
                  {format.number(document.chunkCount)}
                </DocumentCell>
                <DocumentCell label={t('columns.citations')} numeric>
                  {t('citationCount', { count: document.citationCount })}
                </DocumentCell>
                <DocumentCell label={t('columns.added')}>
                  {format.dateTime(new Date(document.createdAt), {
                    dateStyle: 'medium',
                    timeZone: organization.timezone,
                  })}
                </DocumentCell>
                <DocumentCell label={t('columns.uploader')} wrap>
                  {document.createdBy?.name ?? t('exMember')}
                </DocumentCell>
                {canWrite ? (
                  <td
                    className={cn(
                      cellClassName,
                      stickyActionsClassName,
                      '@max-3xl:absolute @max-3xl:end-2 @max-3xl:top-2 @max-3xl:p-0',
                    )}
                  >
                    <DocumentActions orgId={organization.id} document={document} />
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
      <div className="relative w-full sm:max-w-sm">
        <LuSearch
          aria-hidden="true"
          className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
        />
        <input
          type="search"
          aria-label={t('searchLabel')}
          placeholder={t('searchPlaceholder')}
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          className={`${controlClassName} w-full ps-9`}
        />
      </div>
      <DocumentResults organization={organization} search={search} />
    </div>
  );
}
