'use client';

import { useTranslations } from 'next-intl';
import type { DocumentStatus, DocumentSummary } from '@/lib/api/documents';
import { cn } from '@/lib/cn';

const statusClassNames: Record<DocumentStatus, string> = {
  queued: 'bg-muted text-muted-foreground',
  processing: 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200',
  ready: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200',
  failed: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
};

type DocumentStatusBadgeProps = Readonly<{
  status: DocumentSummary['status'];
  progress: number;
  errorCode: DocumentSummary['errorCode'];
}>;

export function DocumentStatusBadge({ status, progress, errorCode }: DocumentStatusBadgeProps) {
  const t = useTranslations('Knowledge');

  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
          statusClassNames[status],
        )}
      >
        <span>{t(`statuses.${status}`)}</span>
        {status === 'processing' ? <span>{t('progress', { progress })}</span> : null}
      </span>
      {status === 'failed' && errorCode ? (
        <span className="text-muted-foreground text-xs">{t(`errors.${errorCode}`)}</span>
      ) : null}
    </div>
  );
}
