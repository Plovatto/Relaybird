import { type ComponentProps, useId } from 'react';

type CheckboxFieldProps = Omit<ComponentProps<'input'>, 'id' | 'type' | 'className'> &
  Readonly<{ label: string; hint: string }>;

export function CheckboxField({ label, hint, ...inputProps }: CheckboxFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <div className="flex items-start gap-3 text-sm">
      <input
        {...inputProps}
        id={id}
        type="checkbox"
        aria-describedby={hintId}
        className="accent-primary focus-visible:ring-ring mt-0.5 size-6 shrink-0 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
      />
      <div>
        <label htmlFor={id} className="text-foreground block font-medium">
          {label}
        </label>
        <p id={hintId} className="text-muted-foreground">
          {hint}
        </p>
      </div>
    </div>
  );
}
