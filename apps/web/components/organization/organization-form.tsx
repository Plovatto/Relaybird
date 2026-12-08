'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { z } from 'zod';
import { SIGNUP_LIMITS } from '@/components/auth/signup-form';
import { FormError } from '@/components/forms/form-error';
import { SelectField } from '@/components/forms/select-field';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import { type Organization, useUpdateOrganization } from '@/lib/api/organizations';
import { getTimeZones } from './timezones';

const LOCALES = ['pt', 'en'] as const;

type OrganizationFormProps = Readonly<{
  organization: Organization;
  canWrite: boolean;
}>;

export function OrganizationForm({ organization, canWrite }: OrganizationFormProps) {
  const t = useTranslations('OrganizationSettings');
  const rules = useFieldRules();
  const update = useUpdateOrganization(organization.id);
  const [saved, setSaved] = useState(false);
  const timeZones = useMemo(() => getTimeZones(organization.timezone), [organization.timezone]);

  const schema = useMemo(
    () =>
      z.object({
        name: rules.text(SIGNUP_LIMITS.organizationName.min, SIGNUP_LIMITS.organizationName.max),
        timezone: z.string().min(1),
        defaultLocale: z.enum(LOCALES),
      }),
    [rules],
  );

  const { form, submit, submitError } = useApiForm(schema, {
    defaultValues: {
      name: organization.name,
      timezone: organization.timezone,
      defaultLocale: organization.defaultLocale,
    },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = submit(async (values) => {
    setSaved(false);
    const updated = await update.mutateAsync(values);
    form.reset({
      name: updated.name,
      timezone: updated.timezone,
      defaultLocale: updated.defaultLocale,
    });
    setSaved(true);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex max-w-xl flex-col gap-4">
      <TextField
        label={t('name')}
        autoComplete="organization"
        disabled={!canWrite}
        {...form.register('name')}
        error={errors.name?.message}
      />
      <SelectField
        label={t('timezone')}
        disabled={!canWrite}
        {...form.register('timezone')}
        error={errors.timezone?.message}
      >
        {timeZones.map((zone) => (
          <option key={zone} value={zone}>
            {zone}
          </option>
        ))}
      </SelectField>
      <SelectField
        label={t('defaultLocale')}
        hint={t('defaultLocaleHint')}
        disabled={!canWrite}
        {...form.register('defaultLocale')}
        error={errors.defaultLocale?.message}
      >
        {LOCALES.map((locale) => (
          <option key={locale} value={locale}>
            {t(`locales.${locale}`)}
          </option>
        ))}
      </SelectField>
      <FormError error={submitError} />
      {saved ? (
        <p role="status" className="text-sm text-green-800 dark:text-green-300">
          {t('saved')}
        </p>
      ) : null}
      {canWrite ? (
        <SubmitButton pending={isSubmitting} className="sm:w-auto sm:self-start">
          {t('save')}
        </SubmitButton>
      ) : null}
    </form>
  );
}
