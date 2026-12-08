import type { ComponentProps } from 'react';
import { Field, type FieldProps, inputClassName } from './field';

export type SelectFieldProps = Omit<ComponentProps<'select'>, 'id' | 'className'> & FieldProps;

export function SelectField({ label, error, hint, className, ...selectProps }: SelectFieldProps) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(control) => <select {...selectProps} {...control} className={inputClassName} />}
    </Field>
  );
}
