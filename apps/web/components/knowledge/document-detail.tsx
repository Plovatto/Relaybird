'use client';

import { useFormatter, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { LuArrowLeft } from 'react-icons/lu';
import { Pill } from '@/components/playground/pill';
import { RequirePermission } from '@/components/session/require-permission';
import { type Membership, useCan, useCurrentOrg } from '@/components/session/session-context';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { Link, useRouter } from '@/i18n/navigation';
import { ApiError } from '@/lib/api/api-error';
import { type DocumentDetail, useDocument } from '@/lib/api/documents';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { cn } from '@/lib/cn';
import { DocumentActions } from './document-actions';
import { DocumentActiveSwitch } from './document-active-switch';
import { DocumentChunks } from './document-chunks';
import { DocumentRenameForm } from './document-rename-form';
import { DocumentStatusBadge } from './document-status-badge';
import { useFormatBytes } from './use-format-bytes';

const KNOWLEDGE_HREF = '/app/knowledge';

function BackLink() {
  const t = useTranslations('DocumentDetail');

  return (
    <Link
      href={KNOWLEDGE_HREF}
      className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center gap-2 self-start rounded-sm text-sm font-medium focus-visible:ring-2 focus-visible:outline-none"
    >
      <LuArrowLeft aria-hidden="true" className="size-4" />
      {t('back')}
    </Link>
  );
}

type MetadataProps = Readonly<{
  organization: Membership['organization'];
  document: DocumentDetail;
}>;

function Metadata({ organization, document }: MetadataProps) {
  const t = useTranslations('Knowledge');
  const tDetail = useTranslations('DocumentDetail');
  const format = useFormatter();
  const formatBytes = useFormatBytes();

  const entries: ReadonlyArray<Readonly<{ label: string; value: ReactNode; wide?: boolean }>> = [
    { label: t('columns.type'), value: t(`sourceTypes.${document.sourceType}`) },
    { label: t('columns.size'), value: formatBytes(document.sizeBytes) },
    {
      label: t('columns.status'),
      value: (
        <DocumentStatusBadge
          status={document.status}
          progress={document.progress}
          errorCode={document.errorCode}
        />
      ),
    },
    { label: t('columns.chunks'), value: format.number(document.chunkCount) },
    { label: t('columns.citations'), value: t('citationCount', { count: document.citationCount }) },
    { label: tDetail('version'), value: format.number(document.version) },
    {
      label: t('columns.added'),
      value: format.dateTime(new Date(document.createdAt), {
        dateStyle: 'medium',
        timeZone: organization.timezone,
      }),
    },
    { label: t('columns.uploader'), value: document.createdBy?.name ?? t('exMember') },
    ...(document.sourceUrl
      ? [{ label: tDetail('source'), value: document.sourceUrl, wide: true }]
      : []),
  ];

  return (
    <dl
      aria-label={tDetail('detailsLabel')}
      className="border-border bg-card grid grid-cols-2 gap-4 rounded-xl border p-4 sm:gap-x-6 lg:grid-cols-4"
    >
      {entries.map(({ label, value, wide }) => (
        <div key={label} className={cn('flex min-w-0 flex-col gap-1', wide && 'col-span-full')}>
          <dt className="text-muted-foreground text-xs font-medium">{label}</dt>
          <dd className="text-sm break-words tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

type DocumentDetailContentProps = Readonly<{
  organization: Membership['organization'];
  document: DocumentDetail;
}>;

function DocumentDetailContent({ organization, document }: DocumentDetailContentProps) {
  const t = useTranslations('Knowledge');
  const tDetail = useTranslations('DocumentDetail');
  const canWrite = useCan('documents:write');
  const router = useRouter();
  const showPreviousVersionNote = document.status === 'failed' && document.version > 0;

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <h1 className="min-w-0 text-xl font-semibold break-words">{document.title}</h1>
          {document.isActive ? null : <Pill tone="neutral">{t('inactive')}</Pill>}
        </div>
        {canWrite ? (
          <DocumentActions
            orgId={organization.id}
            document={document}
            onDeleted={() => router.push(KNOWLEDGE_HREF)}
          />
        ) : null}
      </div>
      <Metadata organization={organization} document={document} />
      {showPreviousVersionNote ? (
        <p role="note" className="border-border bg-muted rounded-md border p-3 text-sm">
          {tDetail('previousVersionNote')}
        </p>
      ) : null}
      {canWrite ? (
        <div className="border-border bg-card flex flex-col gap-4 rounded-xl border p-4">
          <DocumentRenameForm orgId={organization.id} document={document} />
          <DocumentActiveSwitch orgId={organization.id} document={document} />
        </div>
      ) : null}
      <DocumentChunks orgId={organization.id} documentId={document.id} />
    </>
  );
}

type DocumentDetailLoaderProps = Readonly<{
  organization: Membership['organization'];
  documentId: string;
}>;

function DocumentDetailLoader({ organization, documentId }: DocumentDetailLoaderProps) {
  const t = useTranslations('DocumentDetail');
  const getMessage = useApiErrorMessage();
  const { data, error, refetch } = useDocument(organization.id, documentId);

  if (data) {
    return <DocumentDetailContent organization={organization} document={data} />;
  }
  if (error instanceof ApiError && error.code === 'NOT_FOUND') {
    return <EmptyState title={t('notFoundTitle')} description={t('notFoundDescription')} />;
  }
  if (error) {
    return <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />;
  }
  return <Skeleton />;
}

export function DocumentDetailPage({ documentId }: Readonly<{ documentId: string }>) {
  const currentOrg = useCurrentOrg();

  return (
    <RequirePermission permission="documents:read">
      <div className="flex flex-col gap-6">
        <BackLink />
        {currentOrg ? (
          <DocumentDetailLoader organization={currentOrg.organization} documentId={documentId} />
        ) : null}
      </div>
    </RequirePermission>
  );
}
