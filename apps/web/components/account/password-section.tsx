'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { z } from 'zod';
import { SIGNUP_LIMITS } from '@/components/auth/signup-form';
import { FormError } from '@/components/forms/form-error';
import { PasswordField } from '@/components/forms/password-field';
import { SubmitButton } from '@/components/forms/submit-button';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import { useChangePassword } from '@/lib/api/profile';
import { AccountSection } from './account-section';

const EMPTY_VALUES = { currentPassword: '', newPassword: '', confirmPassword: '' };

export function PasswordSection() {
  const t = useTranslations('Account.password');
  const rules = useFieldRules();
  const change = useChangePassword();
  const [saved, setSaved] = useState(false);

  const schema = useMemo(
    () =>
      z
        .object({
          currentPassword: rules.password(1, SIGNUP_LIMITS.password.max),
          newPassword: rules.password(SIGNUP_LIMITS.password.min, SIGNUP_LIMITS.password.max),
          confirmPassword: rules.password(1, SIGNUP_LIMITS.password.max),
        })
        .refine((values) => values.newPassword === values.confirmPassword, {
          message: t('mismatch'),
          path: ['confirmPassword'],
        }),
    [rules, t],
  );

  const { form, submit, submitError } = useApiForm(schema, { defaultValues: EMPTY_VALUES });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = submit(async ({ currentPassword, newPassword }) => {
    setSaved(false);
    await change.mutateAsync({ currentPassword, newPassword });
    form.reset(EMPTY_VALUES);
    setSaved(true);
  });

  return (
    <AccountSection title={t('title')}>
      <form onSubmit={onSubmit} noValidate className="flex max-w-xl flex-col gap-4">
        <PasswordField
          label={t('current')}
          autoComplete="current-password"
          {...form.register('currentPassword')}
          error={errors.currentPassword?.message}
        />
        <PasswordField
          label={t('new')}
          hint={t('hint')}
          autoComplete="new-password"
          {...form.register('newPassword')}
          error={errors.newPassword?.message}
        />
        <PasswordField
          label={t('confirm')}
          autoComplete="new-password"
          {...form.register('confirmPassword')}
          error={errors.confirmPassword?.message}
        />
        <FormError error={submitError} />
        {saved ? (
          <p role="status" className="text-sm text-green-800 dark:text-green-300">
            {t('saved')}
          </p>
        ) : null}
        <SubmitButton pending={isSubmitting} className="sm:w-auto sm:self-start">
          {t('submit')}
        </SubmitButton>
      </form>
    </AccountSection>
  );
}
