import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { Field, type FieldProps, inputClassName } from './field';

export type TextAreaFieldProps = Omit<ComponentProps<'textarea'>, 'id' | 'className'> &
  FieldProps & { inputClassName?: string };

export function TextAreaField({
  label,
  error,
  hint,
  className,
  inputClassName: inputExtraClassName,
  ...textareaProps
}: TextAreaFieldProps) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(control) => (
        <textarea
          {...textareaProps}
          {...control}
          className={cn(inputClassName, 'py-2', inputExtraClassName)}
        />
      )}
    </Field>
  );
}
