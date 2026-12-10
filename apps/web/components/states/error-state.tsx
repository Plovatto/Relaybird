'use client';

import { useTranslations } from 'next-intl';
import { LuCircleAlert, LuRefreshCw } from 'react-icons/lu';
import { primaryButtonClassName } from '@/components/forms/button-styles';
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
        'border-border bg-card flex flex-col items-center gap-3 rounded-xl border px-6 py-10 text-center',
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300">
        <LuCircleAlert aria-hidden="true" className="size-6" />
      </span>
      <p className="text-foreground max-w-prose text-sm font-medium text-pretty">
        {message ?? t('errorMessage')}
      </p>
      <button type="button" onClick={onRetry} className={cn(primaryButtonClassName, 'mt-1')}>
        <LuRefreshCw aria-hidden="true" className="size-4" />
        {t('retry')}
      </button>
    </div>
  );
}
