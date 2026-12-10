'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useId, useMemo, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Field } from '@/components/forms/field';
import { FormError } from '@/components/forms/form-error';
import { SelectField } from '@/components/forms/select-field';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';
import { TextAreaField } from '@/components/forms/textarea-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import { type AssistantSettings, useUpdateAssistantSettings } from '@/lib/api/assistant';

const LOCALES = ['pt', 'en'] as const;
const TONES = ['friendly', 'neutral', 'formal'] as const;
const NAME_MAX_LENGTH = 40;
export const MESSAGE_MAX_LENGTH = 300;
const INSTRUCTIONS_MAX_LENGTH = 500;
const MESSAGE_ROWS = 3;
const INSTRUCTIONS_ROWS = 5;
const THRESHOLD_MIN = 0.5;
const THRESHOLD_MAX = 0.9;
const THRESHOLD_STEP = 0.01;
const THRESHOLD_DIGITS = 2;

type AssistantFormProps = Readonly<{
  orgId: string;
  settings: AssistantSettings;
  canWrite: boolean;
}>;

export function AssistantForm({ orgId, settings, canWrite }: AssistantFormProps) {
  const t = useTranslations('AssistantSettings');
  const format = useFormatter();
  const rules = useFieldRules();
  const update = useUpdateAssistantSettings(orgId);
  const [saved, setSaved] = useState(false);
  const handoffId = useId();

  const schema = useMemo(() => {
    const message = rules.text(1, MESSAGE_MAX_LENGTH);
    return z.object({
      name: rules.text(1, NAME_MAX_LENGTH),
      tone: z.enum(TONES),
      welcome: z.object({ pt: message, en: message }),
      fallback: z.object({ pt: message, en: message }),
      similarityThreshold: z.number().min(THRESHOLD_MIN).max(THRESHOLD_MAX),
      handoffEnabled: z.boolean(),
      extraInstructions: rules.optionalText(INSTRUCTIONS_MAX_LENGTH),
    });
  }, [rules]);

  const { form, submit, submitError } = useApiForm(schema, { defaultValues: settings });
  const { errors, isSubmitting } = form.formState;
  const values = useWatch({ control: form.control });

  const counter = (value: string | undefined, max: number) =>
    t('counter', { count: format.number((value ?? '').trim().length), max: format.number(max) });

  const onSubmit = submit(async (input) => {
    setSaved(false);
    const updated = await update.mutateAsync(input);
    form.reset(updated);
    setSaved(true);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex max-w-xl flex-col gap-4">
      <TextField
        label={t('name')}
        hint={counter(values.name, NAME_MAX_LENGTH)}
        autoComplete="off"
        disabled={!canWrite}
        {...form.register('name')}
        error={errors.name?.message}
      />
      <SelectField
        label={t('tone')}
        hint={t('toneHint')}
        disabled={!canWrite}
        {...form.register('tone')}
        error={errors.tone?.message}
      >
        {TONES.map((tone) => (
          <option key={tone} value={tone}>
            {t(`tones.${tone}`)}
          </option>
        ))}
      </SelectField>
      {LOCALES.map((locale) => (
        <TextAreaField
          key={`welcome-${locale}`}
          label={t(`welcome.${locale}`)}
          hint={counter(values.welcome?.[locale], MESSAGE_MAX_LENGTH)}
          rows={MESSAGE_ROWS}
          disabled={!canWrite}
          {...form.register(`welcome.${locale}`)}
          error={errors.welcome?.[locale]?.message}
        />
      ))}
      {LOCALES.map((locale) => (
        <TextAreaField
          key={`fallback-${locale}`}
          label={t(`fallback.${locale}`)}
          hint={counter(values.fallback?.[locale], MESSAGE_MAX_LENGTH)}
          rows={MESSAGE_ROWS}
          disabled={!canWrite}
          {...form.register(`fallback.${locale}`)}
          error={errors.fallback?.[locale]?.message}
        />
      ))}
      <Field
        label={t('similarityThreshold')}
        hint={t('similarityThresholdHint')}
        error={errors.similarityThreshold?.message}
      >
        {(control) => (
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={THRESHOLD_MIN}
              max={THRESHOLD_MAX}
              step={THRESHOLD_STEP}
              disabled={!canWrite}
              {...control}
              {...form.register('similarityThreshold', { valueAsNumber: true })}
              className="accent-primary focus-visible:ring-ring min-h-11 flex-1 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
            />
            <span aria-hidden="true" className="w-12 text-end text-sm font-medium tabular-nums">
              {(values.similarityThreshold ?? settings.similarityThreshold).toFixed(
                THRESHOLD_DIGITS,
              )}
            </span>
          </div>
        )}
      </Field>
      <div className="flex items-start gap-3 text-sm">
        <input
          id={handoffId}
          type="checkbox"
          aria-describedby={`${handoffId}-hint`}
          disabled={!canWrite}
          {...form.register('handoffEnabled')}
          className="accent-primary focus-visible:ring-ring mt-0.5 size-5 shrink-0 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        />
        <div>
          <label htmlFor={handoffId} className="text-foreground block font-medium">
            {t('handoffEnabled')}
          </label>
          <p id={`${handoffId}-hint`} className="text-muted-foreground">
            {t('handoffEnabledHint')}
          </p>
        </div>
      </div>
      <TextAreaField
        label={t('extraInstructions')}
        hint={counter(values.extraInstructions, INSTRUCTIONS_MAX_LENGTH)}
        rows={INSTRUCTIONS_ROWS}
        disabled={!canWrite}
        {...form.register('extraInstructions')}
        error={errors.extraInstructions?.message}
      />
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
