'use client';

import { cn } from '@/lib/cn';

type ToggleSwitchProps = Readonly<{
  checked: boolean;
  disabled?: boolean;
  labelledBy: string;
  describedBy?: string;
  onToggle: () => void;
}>;

export function ToggleSwitch({
  checked,
  disabled = false,
  labelledBy,
  describedBy,
  onToggle,
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={onToggle}
      className="focus-visible:ring-ring inline-flex min-h-11 shrink-0 items-center rounded-full focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
    >
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex h-6 w-11 items-center rounded-full px-0.5 transition-colors',
          checked ? 'bg-primary' : 'bg-border',
        )}
      >
        <span
          className={cn(
            'bg-background size-5 rounded-full shadow transition-transform motion-reduce:transition-none',
            checked ? 'translate-x-5' : 'translate-x-0',
          )}
        />
      </span>
    </button>
  );
}
