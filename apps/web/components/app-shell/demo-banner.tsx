'use client';

import { useTranslations } from 'next-intl';
import { LuInfo } from 'react-icons/lu';
import { useCurrentOrg } from '@/components/session/session-context';

export function DemoBanner() {
  const t = useTranslations('Demo');
  const organization = useCurrentOrg()?.organization;

  if (!organization?.isDemo) {
    return null;
  }

  return (
    <div
      role="note"
      className="border-border bg-muted text-foreground flex items-start gap-2 rounded-md border p-3 text-sm"
    >
      <LuInfo aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <p>{t('banner')}</p>
    </div>
  );
}
