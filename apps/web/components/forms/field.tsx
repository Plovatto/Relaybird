import { type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';

export const inputClassName =
  'border-border bg-background text-foreground placeholder:text-muted-foreground focus-visible:ring-ring aria-invalid:border-red-600 dark:aria-invalid:border-red-400 block min-h-11 w-full rounded-md border px-3 text-base focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60';

export type FieldControlProps = Readonly<{
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}>;

export type FieldProps = Readonly<{
  label: string;
  error?: string;
  hint?: string;
  className?: string;
}>;

type FieldFrameProps = FieldProps & {
  children: (control: FieldControlProps) => ReactNode;
};

export function Field({ label, error, hint, className, children }: FieldFrameProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-foreground text-sm font-medium">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy || undefined,
      })}
      {hint ? (
        <p id={hintId} className="text-muted-foreground text-sm">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
