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
        'border-border bg-card flex flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center',
        className,
      )}
    >
      <LuInbox aria-hidden="true" className="text-muted-foreground size-8" />
      <p className="text-foreground text-base font-semibold">{title}</p>
      {description ? (
        <p className="text-muted-foreground max-w-prose text-sm">{description}</p>
      ) : undefined}
      {action ? <div className="mt-2">{action}</div> : undefined}
    </div>
  );
}
