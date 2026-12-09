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
import { RecoveryCodes } from '@/components/recovery-codes/recovery-codes';
import { useRegenerateRecoveryCodes } from '@/lib/api/profile';
import { AccountSection } from './account-section';

const EMPTY_VALUES = { password: '' };

export function RecoveryCodesSection() {
  const t = useTranslations('Account.recoveryCodes');
  const rules = useFieldRules();
  const regenerate = useRegenerateRecoveryCodes();
  const [codes, setCodes] = useState<string[] | null>(null);
  const [saved, setSaved] = useState(false);

  const schema = useMemo(
    () => z.object({ password: rules.password(1, SIGNUP_LIMITS.password.max) }),
    [rules],
  );

  const { form, submit, submitError } = useApiForm(schema, { defaultValues: EMPTY_VALUES });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = submit(async ({ password }) => {
    const result = await regenerate.mutateAsync(password);
    form.reset(EMPTY_VALUES);
    setSaved(false);
    setCodes(result.recoveryCodes);
  });

  return (
    <AccountSection title={t('title')}>
      <p className="text-muted-foreground text-sm">{t('description')}</p>
      <form onSubmit={onSubmit} noValidate className="flex max-w-xl flex-col gap-4">
        <PasswordField
          label={t('password')}
          autoComplete="current-password"
          {...form.register('password')}
          error={errors.password?.message}
        />
        <FormError error={submitError} />
        <SubmitButton pending={isSubmitting} className="sm:w-auto sm:self-start">
          {t('submit')}
        </SubmitButton>
      </form>
      {codes ? (
        <RecoveryCodes codes={codes} saved={saved} onSavedChange={setSaved} className="max-w-xl" />
      ) : null}
    </AccountSection>
  );
}
