'use client';

import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { type KeyboardEvent, useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { FormError } from '@/components/forms/form-error';
import { SelectField } from '@/components/forms/select-field';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextAreaField } from '@/components/forms/textarea-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import { type Locale, routing } from '@/i18n/routing';

const QUESTION_MAX_LENGTH = 1000;
const QUESTION_ROWS = 3;

export type QuestionInput = Readonly<{ question: string; locale: Locale }>;

type QuestionFormProps = Readonly<{
  onSubmit: (input: QuestionInput) => Promise<unknown>;
  onClear: () => void;
  canClear: boolean;
}>;

export function QuestionForm({ onSubmit, onClear, canClear }: QuestionFormProps) {
  const t = useTranslations('Playground');
  const format = useFormatter();
  const uiLocale = useLocale();
  const rules = useFieldRules();

  const schema = useMemo(
    () =>
      z.object({
        question: rules.text(1, QUESTION_MAX_LENGTH),
        locale: z.enum(routing.locales),
      }),
    [rules],
  );

  const { form, submit, submitError } = useApiForm(schema, {
    defaultValues: {
      question: '',
      locale: routing.locales.find((locale) => locale === uiLocale) ?? routing.defaultLocale,
    },
  });
  const { errors, isSubmitting } = form.formState;
  const question = useWatch({ control: form.control, name: 'question' });

  const onValid = submit(async (values) => {
    await onSubmit(values);
    form.resetField('question');
  });

  const clear = () => {
    onClear();
    form.setFocus('question');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) {
      return;
    }
    event.preventDefault();
    if (!isSubmitting) {
      event.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <form onSubmit={onValid} noValidate className="flex flex-col gap-4">
      <TextAreaField
        label={t('question')}
        hint={t('questionHint', {
          count: format.number(question.trim().length),
          max: format.number(QUESTION_MAX_LENGTH),
        })}
        rows={QUESTION_ROWS}
        onKeyDown={onKeyDown}
        {...form.register('question')}
        error={errors.question?.message}
      />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SelectField
          label={t('locale')}
          className="sm:w-56"
          {...form.register('locale')}
          error={errors.locale?.message}
        >
          {routing.locales.map((locale) => (
            <option key={locale} value={locale}>
              {t(`locales.${locale}`)}
            </option>
          ))}
        </SelectField>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          {canClear ? (
            <button type="button" onClick={clear} className={secondaryButtonClassName}>
              {t('clear')}
            </button>
          ) : null}
          <SubmitButton pending={isSubmitting} className="sm:w-auto">
            {t('ask')}
          </SubmitButton>
        </div>
      </div>
      <FormError error={submitError} />
    </form>
  );
}
