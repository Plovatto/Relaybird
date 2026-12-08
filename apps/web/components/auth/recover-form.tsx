'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { z } from 'zod';
import { FormError } from '@/components/forms/form-error';
import { PasswordField } from '@/components/forms/password-field';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import { apiClient } from '@/lib/api/client';
import { unwrap } from '@/lib/api/unwrap';
import { SIGNUP_LIMITS } from './signup-form';

export const RECOVER_LIMITS = {
  email: { max: 254 },
  code: { max: 64 },
  password: SIGNUP_LIMITS.password,
} as const;

export type RecoverResult = Readonly<{
  locale: 'pt' | 'en';
  remainingCodes: number;
}>;

type RecoverFormProps = Readonly<{
  onRecovered: (result: RecoverResult) => void;
}>;

export function RecoverForm({ onRecovered }: RecoverFormProps) {
  const t = useTranslations('Auth');
  const rules = useFieldRules();

  const schema = useMemo(
    () =>
      z.object({
        email: rules.email(RECOVER_LIMITS.email.max),
        code: rules.text(1, RECOVER_LIMITS.code.max),
        newPassword: rules.password(RECOVER_LIMITS.password.min, RECOVER_LIMITS.password.max),
      }),
    [rules],
  );

  const { form, submit, submitError } = useApiForm(schema, {
    defaultValues: { email: '', code: '', newPassword: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = submit(async (body) => {
    const { user, remainingCodes } = unwrap(
      await apiClient.POST('/api/auth/recover', {
        body: { email: body.email, code: body.code, newPassword: body.newPassword },
      }),
    );
    onRecovered({ locale: user.locale, remainingCodes });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <TextField
        label={t('email')}
        type="email"
        autoComplete="email"
        inputMode="email"
        {...form.register('email')}
        error={errors.email?.message}
      />
      <TextField
        label={t('recoveryCode')}
        hint={t('recoveryCodeHint')}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        inputClassName="font-mono tracking-wider"
        {...form.register('code')}
        error={errors.code?.message}
      />
      <PasswordField
        label={t('newPassword')}
        hint={t('passwordHint')}
        autoComplete="new-password"
        {...form.register('newPassword')}
        error={errors.newPassword?.message}
      />
      <FormError error={submitError} />
      <SubmitButton pending={isSubmitting}>{t('recover')}</SubmitButton>
    </form>
  );
}
