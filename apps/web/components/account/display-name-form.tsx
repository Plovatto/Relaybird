'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { z } from 'zod';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { TextField } from '@/components/forms/text-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import type { Membership } from '@/components/session/session-context';
import { FormFooter } from '@/components/settings/form-actions';
import { useUpdateDisplayName } from '@/lib/api/members';

const DISPLAY_NAME_MAX_LENGTH = 40;

export function DisplayNameForm({ membership }: Readonly<{ membership: Membership }>) {
  const t = useTranslations('MyOrganizations.displayName');
  const rules = useFieldRules();
  const update = useUpdateDisplayName(membership.organization.id);
  const [saved, setSaved] = useState(false);

  const schema = useMemo(
    () => z.object({ displayName: rules.optionalText(DISPLAY_NAME_MAX_LENGTH) }),
    [rules],
  );

  const { form, submit, submitError } = useApiForm(schema, {
    defaultValues: { displayName: membership.displayName },
  });
  const { errors, isSubmitting } = form.formState;

  const save = async (displayName: string | null) => {
    setSaved(false);
    const updated = await update.mutateAsync(displayName);
    form.reset({ displayName: updated.displayName });
    setSaved(true);
  };

  const onSubmit = submit(({ displayName }) => save(displayName === '' ? null : displayName));

  const onReset = () => {
    form.setValue('displayName', '');
    onSubmit().catch(() => undefined);
  };

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-label={t('formLabel', { name: membership.organization.name })}
      className="flex w-full flex-col gap-3"
    >
      <TextField
        label={t('label')}
        hint={t('hint')}
        autoComplete="nickname"
        {...form.register('displayName')}
        error={errors.displayName?.message}
      />
      <FormFooter
        error={submitError}
        pending={isSubmitting}
        submitLabel={t('save')}
        savedLabel={t('saved')}
        saved={saved}
      />
      <button
        type="button"
        onClick={onReset}
        className={`${secondaryButtonClassName} self-start`}
      >
        {t('reset')}
      </button>
    </form>
  );
}
