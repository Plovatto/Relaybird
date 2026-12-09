'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { z } from 'zod';
import { FormError } from '@/components/forms/form-error';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import { type DocumentDetail, useUpdateDocument } from '@/lib/api/documents';

const DOCUMENT_TITLE_MAX_LENGTH = 200;

type DocumentRenameFormProps = Readonly<{
  orgId: string;
  document: DocumentDetail;
}>;

export function DocumentRenameForm({ orgId, document }: DocumentRenameFormProps) {
  const t = useTranslations('DocumentDetail');
  const rules = useFieldRules();
  const updateDocument = useUpdateDocument(orgId, document.id);

  const schema = useMemo(
    () => z.object({ title: rules.text(1, DOCUMENT_TITLE_MAX_LENGTH) }),
    [rules],
  );

  const { form, submit, submitError } = useApiForm(schema, {
    defaultValues: { title: document.title },
  });
  const { errors, isSubmitting, isDirty } = form.formState;

  const onSubmit = submit(async ({ title }) => {
    const updated = await updateDocument.mutateAsync({ title });
    form.reset({ title: updated.title });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 sm:max-w-md">
      <TextField
        label={t('renameLabel')}
        autoComplete="off"
        {...form.register('title')}
        error={errors.title?.message}
      />
      <FormError error={submitError} />
      <SubmitButton pending={isSubmitting} disabled={!isDirty} className="sm:w-auto sm:self-start">
        {t('renameSave')}
      </SubmitButton>
    </form>
  );
}
