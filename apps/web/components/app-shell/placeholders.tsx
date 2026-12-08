'use client';

import { useTranslations } from 'next-intl';

export function PresenceIndicatorPlaceholder() {
  const t = useTranslations('AppShell');

  return (
    <div
      title={t('comingSoon')}
      className="text-muted-foreground flex min-h-11 items-center gap-2 px-2 text-sm"
    >
      <span aria-hidden="true" className="bg-muted-foreground size-2.5 rounded-full" />
      <span>{t('presence')}</span>
    </div>
  );
}
