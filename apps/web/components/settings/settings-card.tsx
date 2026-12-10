import { type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';

export const settingsCardClassName =
  'bg-card flex min-w-0 flex-col gap-4 rounded-xl border p-4 sm:p-6';

type SettingsCardProps = Readonly<{
  title?: string;
  description?: string;
  tone?: 'default' | 'danger';
  className?: string;
  children: ReactNode;
}>;

export function SettingsCard({
  title,
  description,
  tone = 'default',
  className,
  children,
}: SettingsCardProps) {
  const titleId = useId();
  const danger = tone === 'danger';
  const frameClassName = cn(
    settingsCardClassName,
    danger ? 'border-red-700/60 dark:border-red-300/50' : 'border-border',
    className,
  );

  if (!title) {
    return <div className={frameClassName}>{children}</div>;
  }

  return (
    <section aria-labelledby={titleId} className={frameClassName}>
      <header className="flex flex-col gap-1">
        <h2
          id={titleId}
          className={cn('text-lg font-semibold', danger && 'text-red-700 dark:text-red-300')}
        >
          {title}
        </h2>
        {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
      </header>
      {children}
    </section>
  );
}
