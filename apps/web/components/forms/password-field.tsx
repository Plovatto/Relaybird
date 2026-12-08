'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { LuEye, LuEyeOff } from 'react-icons/lu';
import { cn } from '@/lib/cn';
import { Field, inputClassName } from './field';
import type { TextFieldProps } from './text-field';

export function PasswordField({
  label,
  error,
  hint,
  className,
  inputClassName: inputExtraClassName,
  ...inputProps
}: Omit<TextFieldProps, 'type'>) {
  const t = useTranslations('Forms');
  const [visible, setVisible] = useState(false);

  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(control) => (
        <div className="relative">
          <input
            autoComplete="current-password"
            {...inputProps}
            {...control}
            type={visible ? 'text' : 'password'}
            className={cn(inputClassName, 'pr-12', inputExtraClassName)}
          />
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute inset-y-0 right-0 inline-flex min-w-11 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:outline-none"
          >
            {visible ? (
              <LuEyeOff aria-hidden="true" className="size-5" />
            ) : (
              <LuEye aria-hidden="true" className="size-5" />
            )}
            <span className="sr-only">{visible ? t('hidePassword') : t('showPassword')}</span>
          </button>
        </div>
      )}
    </Field>
  );
}
