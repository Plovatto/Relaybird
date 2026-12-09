'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { z } from 'zod';
import { Dialog } from '@/components/dialog/dialog';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { SubmitButton } from '@/components/forms/submit-button';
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
    <Dialog title={t('url.title')} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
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
        {submitError ? <UploadError error={submitError} className="text-sm" /> : null}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className={secondaryButtonClassName}>
            {t('cancel')}
          </button>
          <SubmitButton pending={isSubmitting} className="sm:w-auto">
            {t('submit')}
          </SubmitButton>
        </div>
      </form>
    </Dialog>
  );
}
