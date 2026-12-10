import type { ReactNode } from 'react';
import { LuInbox } from 'react-icons/lu';
import { cn } from '@/lib/cn';

type EmptyStateProps = Readonly<{
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}>;

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'border-border bg-card flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-10 text-center',
        className,
      )}
    >
      <span className="bg-muted text-muted-foreground mb-1 flex size-12 items-center justify-center rounded-full">
        <LuInbox aria-hidden="true" className="size-6" />
      </span>
      <p className="text-foreground text-base font-semibold text-balance">{title}</p>
      {description ? (
        <p className="text-muted-foreground max-w-prose text-sm text-pretty">{description}</p>
      ) : undefined}
      {action ? <div className="mt-3">{action}</div> : undefined}
    </div>
  );
}
