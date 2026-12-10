import { cn } from '@/lib/cn';

const buttonBaseClassName =
  'focus-visible:ring-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60';

export const primaryButtonClassName = `${buttonBaseClassName} bg-primary text-primary-foreground hover:bg-primary/90`;

export const secondaryButtonClassName = `${buttonBaseClassName} border-border bg-card text-foreground hover:bg-muted border`;

export const destructiveButtonClassName = `${buttonBaseClassName} bg-red-700 text-white hover:bg-red-800 dark:bg-red-600 dark:hover:bg-red-700`;

export const dangerOutlineButtonClassName = cn(
  buttonBaseClassName,
  'shrink-0 border border-red-700 text-red-700 hover:bg-red-50 focus-visible:ring-red-700 dark:border-red-300 dark:text-red-300 dark:hover:bg-red-950',
);
