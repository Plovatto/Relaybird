'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { MESSAGE_MAX_LENGTH } from '@/components/assistant/assistant-form';
import { TextAreaField } from '@/components/forms/textarea-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import { FormFooter } from '@/components/settings/form-actions';
import { type AssistantSettings, useUpdateAssistantSettings } from '@/lib/api/assistant';

const LOCALES = ['pt', 'en'] as const;
const MESSAGE_ROWS = 3;

export type WelcomeDraft = AssistantSettings['welcome'];

type WelcomeFormProps = Readonly<{
  orgId: string;
  assistant: AssistantSettings;
  canWrite: boolean;
  onDraftChange: (welcome: WelcomeDraft) => void;
}>;

export function WelcomeForm({ orgId, assistant, canWrite, onDraftChange }: WelcomeFormProps) {
  const t = useTranslations('WidgetSettings');
  const format = useFormatter();
  const rules = useFieldRules();
  const update = useUpdateAssistantSettings(orgId);
  const [saved, setSaved] = useState(false);

  const schema = useMemo(() => {
    const message = rules.text(1, MESSAGE_MAX_LENGTH);
    return z.object({ welcome: z.object({ pt: message, en: message }) });
  }, [rules]);

  const { form, submit, submitError } = useApiForm(schema, {
    defaultValues: { welcome: assistant.welcome },
  });
  const { errors, isSubmitting } = form.formState;
  const values = useWatch({ control: form.control });
  const { pt = '', en = '' } = values.welcome ?? {};

  useEffect(() => {
    onDraftChange({ pt, en });
  }, [pt, en, onDraftChange]);

  const onSubmit = submit(async (input) => {
    setSaved(false);
    const updated = await update.mutateAsync({ ...assistant, welcome: input.welcome });
    form.reset({ welcome: updated.welcome });
    setSaved(true);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {LOCALES.map((locale) => (
        <TextAreaField
          key={locale}
          label={t(`welcome.${locale}`)}
          hint={t('counter', {
            count: format.number((values.welcome?.[locale] ?? '').trim().length),
            max: format.number(MESSAGE_MAX_LENGTH),
          })}
          rows={MESSAGE_ROWS}
          disabled={!canWrite}
          {...form.register(`welcome.${locale}`)}
          error={errors.welcome?.[locale]?.message}
        />
      ))}
      <FormFooter
        error={submitError}
        pending={isSubmitting}
        submitLabel={t('welcomeSave')}
        savedLabel={t('welcomeSaved')}
        saved={saved}
        canSubmit={canWrite}
      />
    </form>
  );
}
