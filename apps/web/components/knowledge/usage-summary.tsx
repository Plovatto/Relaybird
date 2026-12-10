'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { UsageMeter } from '@/components/usage/usage-meter';
import { useDocumentUsage } from '@/lib/api/documents';
import { useFormatBytes } from './use-format-bytes';

export function UsageSummary({ orgId }: Readonly<{ orgId: string }>) {
  const t = useTranslations('Knowledge.usage');
  const format = useFormatter();
  const formatBytes = useFormatBytes();
  const { data } = useDocumentUsage(orgId);

  if (!data) {
    return null;
  }

  return (
    <section aria-label={t('label')} className="@container">
      <div className="border-border bg-card grid gap-4 rounded-xl border p-4 @xl:grid-cols-3 @xl:gap-6">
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
      </div>
    </section>
  );
}
