import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type PillTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

const toneClassNames: Record<PillTone, string> = {
  success: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200',
  info: 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200',
  warning: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  danger: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
  neutral: 'bg-muted text-muted-foreground',
};

type PillProps = Readonly<{ tone: PillTone; children: ReactNode }>;

export function Pill({ tone, children }: PillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        toneClassNames[tone],
      )}
    >
      {children}
    </span>
  );
}
