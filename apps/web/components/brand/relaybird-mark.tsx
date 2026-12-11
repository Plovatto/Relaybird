import { cn } from '@/lib/cn';

export function RelaybirdMark({ className }: Readonly<{ className?: string }>) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 32 32"
      className={cn('text-primary size-8 shrink-0', className)}
    >
      <rect width="32" height="32" rx="7" fill="currentColor" />
      <path
        className="fill-primary-foreground"
        d="M7 22c0-7 5-12 12-12h6l-3 3.5c0 6-4.500 9.500-10 9.500H7z"
      />
      <circle cx="20" cy="14.500" r="1.200" fill="currentColor" />
    </svg>
  );
}
