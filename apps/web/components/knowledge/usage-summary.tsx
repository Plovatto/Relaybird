'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useDocumentUsage } from '@/lib/api/documents';
import { useFormatBytes } from './use-format-bytes';

type UsageMeterProps = Readonly<{
  label: string;
  used: number;
  limit: number;
  display: string;
}>;

function UsageMeter({ label, used, limit, display }: UsageMeterProps) {
  const ratio = limit > 0 ? Math.min(1, used / limit) : 0;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{display}</span>
      </div>
      <progress aria-label={label} value={used} max={Math.max(limit, 1)} className="sr-only" />
      <div aria-hidden="true" className="bg-muted h-2 overflow-hidden rounded-full">
        <div
          className={ratio >= 1 ? 'h-full bg-red-600' : 'bg-primary h-full'}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}

export function UsageSummary({ orgId }: Readonly<{ orgId: string }>) {
  const t = useTranslations('Knowledge.usage');
  const format = useFormatter();
  const formatBytes = useFormatBytes();
  const { data } = useDocumentUsage(orgId);

  if (!data) {
    return null;
  }

  return (
    <section
      aria-label={t('label')}
      className="border-border bg-card grid gap-4 rounded-xl border p-4 sm:grid-cols-3"
    >
      <UsageMeter
        label={t('documents')}
        used={data.documents.used}
        limit={data.documents.limit}
        display={t('value', {
          used: format.number(data.documents.used),
          limit: format.number(data.documents.limit),
        })}
      />
      <UsageMeter
        label={t('storage')}
        used={data.storageBytes.used}
        limit={data.storageBytes.limit}
        display={t('value', {
          used: formatBytes(data.storageBytes.used),
          limit: formatBytes(data.storageBytes.limit),
        })}
      />
      <UsageMeter
        label={t('chunks')}
        used={data.chunks.used}
        limit={data.chunks.limit}
        display={t('value', {
          used: format.number(data.chunks.used),
          limit: format.number(data.chunks.limit),
        })}
      />
    </section>
  );
}
