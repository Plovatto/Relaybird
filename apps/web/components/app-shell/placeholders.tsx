'use client';

import { useTranslations } from 'next-intl';
import { LuBuilding2, LuChevronsUpDown, LuCircleUser } from 'react-icons/lu';
import { cn } from '@/lib/cn';

export function OrganizationSwitcherPlaceholder({ collapsed }: Readonly<{ collapsed: boolean }>) {
  const t = useTranslations('AppShell');

  return (
    <button
      type="button"
      disabled
      title={t('comingSoon')}
      className={cn(
        'border-border text-muted-foreground flex min-h-11 w-full items-center gap-3 rounded-md border px-3 text-sm disabled:cursor-not-allowed disabled:opacity-70',
        collapsed && 'md:justify-center md:px-0',
      )}
    >
      <LuBuilding2 aria-hidden="true" className="size-5 shrink-0" />
      <span className={cn('flex-1 truncate text-left', collapsed && 'md:sr-only')}>
        {t('organization')}
      </span>
      <LuChevronsUpDown
        aria-hidden="true"
        className={cn('size-4 shrink-0', collapsed && 'md:hidden')}
      />
    </button>
  );
}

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

export function AccountMenuPlaceholder() {
  const t = useTranslations('AppShell');

  return (
    <button
      type="button"
      disabled
      title={t('comingSoon')}
      className="text-muted-foreground inline-flex size-11 items-center justify-center rounded-md disabled:cursor-not-allowed disabled:opacity-70"
    >
      <LuCircleUser aria-hidden="true" className="size-6" />
      <span className="sr-only">{t('account')}</span>
    </button>
  );
}
