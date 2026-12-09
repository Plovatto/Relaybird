'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useEffect, useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { FormError } from '@/components/forms/form-error';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';
import { TextAreaField } from '@/components/forms/textarea-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import {
  type FaqEntry,
  type FaqEntryInput,
  type FaqEntryUpdate,
  useCreateFaqEntry,
  useUpdateFaqEntry,
} from '@/lib/api/faq';

const QUESTION_MAX_LENGTH = 300;
const ANSWER_MAX_LENGTH = 3000;
const ANSWER_ROWS = 5;

type FaqEntryFormProps = Readonly<{
  label: string;
  initialValues: FaqEntryInput;
  onSubmit: (values: FaqEntryInput) => Promise<unknown>;
  onClose: () => void;
}>;

function FaqEntryForm({ label, initialValues, onSubmit, onClose }: FaqEntryFormProps) {
  const t = useTranslations('Knowledge.faq');
  const format = useFormatter();
  const rules = useFieldRules();

  const schema = useMemo(
    () =>
      z.object({
        question: rules.text(1, QUESTION_MAX_LENGTH),
        answer: rules.text(1, ANSWER_MAX_LENGTH),
      }),
    [rules],
  );

  const { form, submit, submitError } = useApiForm(schema, { defaultValues: initialValues });
  const { errors, isSubmitting } = form.formState;
  const [question = '', answer = ''] = useWatch({
    control: form.control,
    name: ['question', 'answer'],
  });

  useEffect(() => {
    form.setFocus('question');
  }, [form]);

  const counter = (value: string, max: number) =>
    t('counter', { count: format.number(value.trim().length), max: format.number(max) });

  const onValid = submit(async (values) => {
    await onSubmit(values);
    onClose();
  });

  return (
    <form
      aria-label={label}
      onSubmit={onValid}
      noValidate
      className="border-border bg-card flex flex-col gap-4 rounded-xl border p-4"
    >
      <TextField
        label={t('question')}
        hint={counter(question, QUESTION_MAX_LENGTH)}
        autoComplete="off"
        {...form.register('question')}
        error={errors.question?.message}
      />
      <TextAreaField
        label={t('answer')}
        hint={counter(answer, ANSWER_MAX_LENGTH)}
        rows={ANSWER_ROWS}
        {...form.register('answer')}
        error={errors.answer?.message}
      />
      <FormError error={submitError} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className={secondaryButtonClassName}>
          {t('cancel')}
        </button>
        <SubmitButton pending={isSubmitting} className="sm:w-auto">
          {t('save')}
        </SubmitButton>
      </div>
    </form>
  );
}

type FaqCreateFormProps = Readonly<{
  orgId: string;
  initialQuestion: string;
  onClose: () => void;
}>;

export function FaqCreateForm({ orgId, initialQuestion, onClose }: FaqCreateFormProps) {
  const t = useTranslations('Knowledge.faq');
  const create = useCreateFaqEntry(orgId);

  return (
    <FaqEntryForm
      label={t('createFormLabel')}
      initialValues={{ question: initialQuestion, answer: '' }}
      onSubmit={create.mutateAsync}
      onClose={onClose}
    />
  );
}

type FaqEditFormProps = Readonly<{
  orgId: string;
  entry: FaqEntry;
  onClose: () => void;
}>;

export function FaqEditForm({ orgId, entry, onClose }: FaqEditFormProps) {
  const t = useTranslations('Knowledge.faq');
  const update = useUpdateFaqEntry(orgId, entry.id);

  const save = async (values: FaqEntryInput) => {
    const changes: FaqEntryUpdate = {
      ...(values.question === entry.question ? {} : { question: values.question }),
      ...(values.answer === entry.answer ? {} : { answer: values.answer }),
    };
    if (Object.keys(changes).length > 0) {
      await update.mutateAsync(changes);
    }
  };

  return (
    <FaqEntryForm
      label={t('editFormLabel')}
      initialValues={{ question: entry.question, answer: entry.answer }}
      onSubmit={save}
      onClose={onClose}
    />
  );
}
