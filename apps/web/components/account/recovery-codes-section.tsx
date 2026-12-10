'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { z } from 'zod';
import { SIGNUP_LIMITS } from '@/components/auth/signup-form';
import { PasswordField } from '@/components/forms/password-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import { RecoveryCodes } from '@/components/recovery-codes/recovery-codes';
import { FormFooter } from '@/components/settings/form-actions';
import { SettingsCard } from '@/components/settings/settings-card';
import { useRegenerateRecoveryCodes } from '@/lib/api/profile';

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
    <SettingsCard title={t('title')} description={t('description')}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <PasswordField
          label={t('password')}
          autoComplete="current-password"
          {...form.register('password')}
          error={errors.password?.message}
        />
        <FormFooter error={submitError} pending={isSubmitting} submitLabel={t('submit')} />
      </form>
      {codes ? (
        <RecoveryCodes codes={codes} saved={saved} onSavedChange={setSaved} />
      ) : null}
    </SettingsCard>
  );
}
