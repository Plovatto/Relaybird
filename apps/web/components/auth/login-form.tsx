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
import { Link, useRouter } from '@/i18n/navigation';
import { apiClient } from '@/lib/api/client';
import { unwrap } from '@/lib/api/unwrap';

const HOME_PATH = '/app';
const LOGIN_LIMITS = { email: { max: 254 }, password: { max: 128 } } as const;

const linkClass =
  'text-foreground focus-visible:ring-ring rounded-sm font-medium underline underline-offset-4 focus-visible:ring-2 focus-visible:outline-none';

type LoginFormProps = Readonly<{
  next?: string | undefined;
}>;

export function LoginForm({ next }: LoginFormProps) {
  const t = useTranslations('Auth');
  const router = useRouter();
  const rules = useFieldRules();

  const schema = useMemo(
    () =>
      z.object({
        email: rules.email(LOGIN_LIMITS.email.max),
        password: rules.password(1, LOGIN_LIMITS.password.max),
      }),
    [rules],
  );

  const { form, submit, submitError } = useApiForm(schema, {
    defaultValues: { email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = submit(async (body) => {
    const { user } = unwrap(await apiClient.POST('/api/auth/login', { body }));
    router.push(next ?? HOME_PATH, { locale: user.locale });
  });

  const carryNext = next ? `?next=${encodeURIComponent(next)}` : '';

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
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
          autoComplete="current-password"
          {...form.register('password')}
          error={errors.password?.message}
        />
        <FormError error={submitError} />
        <SubmitButton pending={isSubmitting}>{t('login')}</SubmitButton>
      </form>
      <div className="text-muted-foreground flex flex-col items-center gap-2 text-sm">
        <Link href={`/recover${carryNext}`} className={linkClass}>
          {t('forgotPassword')}
        </Link>
        <p>
          {t('noAccount')}{' '}
          <Link href={`/signup${carryNext}`} className={linkClass}>
            {t('signup')}
          </Link>
        </p>
      </div>
    </>
  );
}
