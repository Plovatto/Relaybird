'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { z } from 'zod';
import { FormDialog } from '@/components/dialog/form-dialog';
import { TextField } from '@/components/forms/text-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import { useImportUrl } from '@/lib/api/documents';
import { UploadError } from './upload-error';

const URL_MAX_LENGTH = 2048;

type ImportUrlDialogProps = Readonly<{
  orgId: string;
  onClose: () => void;
}>;

export function ImportUrlDialog({ orgId, onClose }: ImportUrlDialogProps) {
  const t = useTranslations('Knowledge.import');
  const rules = useFieldRules();
  const importUrl = useImportUrl(orgId);

  const schema = useMemo(() => z.object({ url: rules.url(URL_MAX_LENGTH) }), [rules]);

  const { form, submit, submitError } = useApiForm(schema, { defaultValues: { url: '' } });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = submit(async ({ url }) => {
    await importUrl.mutateAsync(url);
    onClose();
  });

  return (
    <FormDialog
      title={t('url.title')}
      onClose={onClose}
      onSubmit={onSubmit}
      error={submitError ? <UploadError error={submitError} className="text-sm" /> : null}
      pending={isSubmitting}
      cancelLabel={t('cancel')}
      submitLabel={t('submit')}
    >
      <TextField
        data-autofocus
        type="url"
        inputMode="url"
        autoComplete="off"
        label={t('url.label')}
        hint={t('url.hint')}
        placeholder="https://"
        {...form.register('url')}
        error={errors.url?.message}
      />
    </FormDialog>
  );
}
