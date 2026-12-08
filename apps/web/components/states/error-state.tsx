'use client';

import { useTranslations } from 'next-intl';
import { LuCircleAlert, LuRefreshCw } from 'react-icons/lu';
import { cn } from '@/lib/cn';

type ErrorStateProps = Readonly<{
  message?: string;
  onRetry: () => void;
  className?: string;
}>;

export function ErrorState({ message, onRetry, className }: ErrorStateProps) {
  const t = useTranslations('States');

  return (
    <div
      role="alert"
      className={cn(
        'border-border bg-card flex flex-col items-center gap-3 rounded-xl border p-8 text-center',
        className,
      )}
    >
      <LuCircleAlert aria-hidden="true" className="text-muted-foreground size-8" />
      <p className="text-foreground text-sm font-medium">{message ?? t('errorMessage')}</p>
      <button
        type="button"
        onClick={onRetry}
        className="bg-primary text-primary-foreground focus-visible:ring-ring mt-2 inline-flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <LuRefreshCw aria-hidden="true" className="size-4" />
        {t('retry')}
      </button>
    </div>
  );
}
