'use client';

import { useTranslations } from 'next-intl';
import { RelaybirdMark } from '@/components/brand/relaybird-mark';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

type BrandLinkProps = Readonly<{
  collapsed?: boolean;
  className?: string;
}>;

export function BrandLink({ collapsed = false, className }: BrandLinkProps) {
  const t = useTranslations('Brand');

  return (
    <Link
      href="/app"
      className={cn(
        'focus-visible:ring-ring flex min-h-11 min-w-0 items-center gap-3 rounded-md px-2 text-lg font-semibold tracking-tight focus-visible:ring-2 focus-visible:outline-none',
        collapsed && 'md:w-full md:justify-center md:px-0',
        className,
      )}
    >
      <RelaybirdMark />
      <span className={cn('truncate', collapsed && 'md:sr-only')}>{t('name')}</span>
    </Link>
  );
}
