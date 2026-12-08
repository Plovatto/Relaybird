import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { Field, type FieldProps, inputClassName } from './field';

export type TextFieldProps = Omit<ComponentProps<'input'>, 'id' | 'className'> &
  FieldProps & { inputClassName?: string };

export function TextField({
  label,
  error,
  hint,
  className,
  inputClassName: inputExtraClassName,
  ...inputProps
}: TextFieldProps) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(control) => (
        <input {...inputProps} {...control} className={cn(inputClassName, inputExtraClassName)} />
      )}
    </Field>
  );
}
