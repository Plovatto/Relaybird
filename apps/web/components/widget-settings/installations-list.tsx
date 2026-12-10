'use client';

import { useFormatter, useNow, useTranslations } from 'next-intl';
import type { WidgetInstallation } from '@/lib/api/widget';

type InstallationsListProps = Readonly<{ installations: readonly WidgetInstallation[] }>;

export function InstallationsList({ installations }: InstallationsListProps) {
  const t = useTranslations('WidgetSettings');
  const format = useFormatter();
  const now = useNow();

  if (installations.length === 0) {
    return <p className="text-muted-foreground text-sm">{t('installationsEmpty')}</p>;
  }

  return (
    <ul className="divide-border border-border divide-y rounded-md border">
      {installations.map((installation) => (
        <li
          key={installation.origin}
          className="flex flex-col gap-0.5 px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4"
        >
          <span className="font-mono break-all">{installation.origin}</span>
          <span className="text-muted-foreground shrink-0">
            {t('installationSeen', {
              time: format.relativeTime(new Date(installation.lastSeenAt), now),
            })}
          </span>
        </li>
      ))}
    </ul>
  );
}
