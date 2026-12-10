import type { ReactNode, Ref } from 'react';
import { cn } from '@/lib/cn';

type PageHeaderProps = Readonly<{
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  titleId?: string;
  titleRef?: Ref<HTMLHeadingElement>;
  size?: 'page' | 'auth';
  className?: string;
}>;

export function PageHeader({
  title,
  description,
  actions,
  titleId,
  titleRef,
  size = 'page',
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between',
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h1
          id={titleId}
          ref={titleRef}
          tabIndex={titleRef ? -1 : undefined}
          className={cn(
            'font-semibold tracking-tight break-words focus:outline-none',
            size === 'auth' ? 'text-2xl' : 'text-xl sm:text-2xl',
          )}
        >
          {title}
        </h1>
        {description ? (
          <div className="text-muted-foreground max-w-prose text-sm text-pretty">{description}</div>
        ) : undefined}
      </div>
      {actions ? (
        <div className="flex flex-col gap-2 sm:shrink-0 sm:flex-row sm:items-center sm:justify-end">
          {actions}
        </div>
      ) : undefined}
    </header>
  );
}
