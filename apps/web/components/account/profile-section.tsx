'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { z } from 'zod';
import { SIGNUP_LIMITS } from '@/components/auth/signup-form';
import { FormError } from '@/components/forms/form-error';
import { LocaleSelectField } from '@/components/forms/locale-select-field';
import { TextField } from '@/components/forms/text-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import { useSession } from '@/components/session/session-context';
import { FormFooter } from '@/components/settings/form-actions';
import { SettingsCard } from '@/components/settings/settings-card';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { useUpdateProfile } from '@/lib/api/profile';

export function ProfileSection() {
  const t = useTranslations('Account.profile');
  const tDemo = useTranslations('Demo');
  const rules = useFieldRules();
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useSession();
  const update = useUpdateProfile();
  const themeUpdate = useUpdateProfile();
  const [saved, setSaved] = useState(false);

  const schema = useMemo(
    () =>
      z.object({
        name: rules.text(SIGNUP_LIMITS.name.min, SIGNUP_LIMITS.name.max),
        locale: z.enum(routing.locales),
      }),
    [rules],
  );

  const { form, submit, submitError } = useApiForm(schema, {
    defaultValues: { name: user.name, locale: user.locale },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = submit(async (values) => {
    setSaved(false);
    const { user: updated } = await update.mutateAsync(
      user.isDemo ? { locale: values.locale } : values,
    );
    form.reset({ name: updated.name, locale: updated.locale });
    if (updated.locale !== user.locale) {
      router.replace(pathname, { locale: updated.locale });
      return;
    }
    setSaved(true);
  });

  return (
    <SettingsCard title={t('title')}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          label={t('name')}
          autoComplete="name"
          readOnly={user.isDemo}
          hint={user.isDemo ? tDemo('nameLocked') : undefined}
          {...form.register('name')}
          error={errors.name?.message}
        />
        <TextField label={t('email')} value={user.email} readOnly autoComplete="email" />
        <LocaleSelectField
          label={t('locale')}
          optionLabel={(locale) => t(`locales.${locale}`)}
          {...form.register('locale')}
          error={errors.locale?.message}
        />
        <FormFooter
          error={submitError}
          pending={isSubmitting}
          submitLabel={t('save')}
          savedLabel={t('saved')}
          saved={saved}
        />
      </form>
      <div className="border-border flex flex-col gap-2 border-t pt-4">
        <ThemeSwitcher onSelect={(theme) => themeUpdate.mutate({ theme })} />
        <FormError error={themeUpdate.error} />
      </div>
    </SettingsCard>
  );
}
