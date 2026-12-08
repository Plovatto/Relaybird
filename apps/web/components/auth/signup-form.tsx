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

export const SIGNUP_LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
  password: { min: 10, max: 128 },
  organizationName: { min: 2, max: 60 },
} as const;

type SignupFormProps = Readonly<{
  withOrganization: boolean;
  onSignedUp: (recoveryCodes: string[]) => void;
}>;

export function SignupForm({ withOrganization, onSignedUp }: SignupFormProps) {
  const t = useTranslations('Auth');
  const rules = useFieldRules();

  const schema = useMemo(
    () =>
      z.object({
        name: rules.text(SIGNUP_LIMITS.name.min, SIGNUP_LIMITS.name.max),
        email: rules.email(SIGNUP_LIMITS.email.max),
        password: rules.password(SIGNUP_LIMITS.password.min, SIGNUP_LIMITS.password.max),
        organizationName: withOrganization
          ? rules.text(SIGNUP_LIMITS.organizationName.min, SIGNUP_LIMITS.organizationName.max)
          : z.string().optional(),
      }),
    [rules, withOrganization],
  );

  const { form, submit, submitError } = useApiForm(schema, {
    defaultValues: { name: '', email: '', password: '', organizationName: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = submit(async ({ name, email, password, organizationName }) => {
    const result = unwrap(
      await apiClient.POST('/api/auth/signup', {
        body: { name, email, password, ...(withOrganization ? { organizationName } : {}) },
      }),
    );
    onSignedUp(result.recoveryCodes);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <TextField
        label={t('name')}
        autoComplete="name"
        {...form.register('name')}
        error={errors.name?.message}
      />
      <TextField
        label={t('email')}
        type="email"
        autoComplete="email"
        inputMode="email"
        {...form.register('email')}
        error={errors.email?.message}
      />
      <PasswordField
        label={t('password')}
        hint={t('passwordHint')}
        autoComplete="new-password"
        {...form.register('password')}
        error={errors.password?.message}
      />
      {withOrganization ? (
        <TextField
          label={t('organizationName')}
          autoComplete="organization"
          {...form.register('organizationName')}
          error={errors.organizationName?.message}
        />
      ) : null}
      <FormError error={submitError} />
      <SubmitButton pending={isSubmitting}>{t('signup')}</SubmitButton>
    </form>
  );
}
