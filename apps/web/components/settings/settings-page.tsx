import { type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';

type SettingsPageProps = Readonly<{
  title: string;
  description?: string;
  action?: ReactNode;
  width?: 'narrow' | 'wide';
  children: ReactNode;
}>;

export function SettingsPage({
  title,
  description,
  action,
  width = 'narrow',
  children,
}: SettingsPageProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn('flex w-full flex-col gap-6', width === 'narrow' && 'max-w-2xl')}
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 id={titleId} className="text-xl font-semibold sm:text-2xl">
            {title}
          </h1>
          {description ? (
            <p className="text-muted-foreground max-w-prose text-sm">{description}</p>
          ) : null}
        </div>
        {action ? <div className="flex flex-col sm:shrink-0 sm:flex-row">{action}</div> : null}
      </header>
      {children}
    </section>
  );
}
