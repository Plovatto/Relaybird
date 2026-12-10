'use client';

import { useTranslations } from 'next-intl';
import { Pill, type PillTone } from '@/components/playground/pill';
import type { DocumentStatus, DocumentSummary } from '@/lib/api/documents';

const statusTones: Record<DocumentStatus, PillTone> = {
  queued: 'neutral',
  processing: 'info',
  ready: 'success',
  failed: 'danger',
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
      <Pill tone={statusTones[status]}>
        <span>{t(`statuses.${status}`)}</span>
        {status === 'processing' ? (
          <span className="ms-1 tabular-nums">{t('progress', { progress })}</span>
        ) : null}
      </Pill>
      {status === 'failed' && errorCode ? (
        <span className="text-muted-foreground max-w-48 text-xs whitespace-normal">
          {t(`errors.${errorCode}`)}
        </span>
      ) : null}
    </div>
  );
}
