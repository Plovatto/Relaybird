import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';

type SkeletonProps = Readonly<{ lines?: number; className?: string }>;

export function Skeleton({ lines = 3, className }: SkeletonProps) {
  const t = useTranslations('States');

  return (
    <div role="status" aria-busy="true" className={cn('flex flex-col gap-3', className)}>
      <span className="sr-only">{t('loading')}</span>
      {Array.from({ length: lines }, (_, index) => (
        <div
          key={`line-${index}`}
          aria-hidden="true"
          className={cn(
            'bg-muted h-4 rounded-md motion-safe:animate-pulse',
            index === lines - 1 ? 'w-2/3' : 'w-full',
          )}
        />
      ))}
    </div>
  );
}
