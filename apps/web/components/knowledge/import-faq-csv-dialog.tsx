'use client';

import { useTranslations } from 'next-intl';
import { type ChangeEvent, useMemo } from 'react';
import { LuDownload } from 'react-icons/lu';
import { z } from 'zod';
import { FormDialog } from '@/components/dialog/form-dialog';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { Field, inputClassName } from '@/components/forms/field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useImportFaqCsv } from '@/lib/api/documents';
import { readFaqCsvRowErrors } from '@/lib/api/faq-csv-errors';
import { FaqCsvRowErrorList } from './faq-csv-row-errors';
import { downloadFaqCsvTemplate } from './faq-csv-template';
import { UploadError } from './upload-error';

type ImportFaqCsvDialogProps = Readonly<{
  orgId: string;
  onClose: () => void;
}>;

function ImportCsvError({ error }: Readonly<{ error: unknown }>) {
  const rowErrors = readFaqCsvRowErrors(error);

  return rowErrors ? (
    <FaqCsvRowErrorList {...rowErrors} />
  ) : (
    <UploadError error={error} className="text-sm" />
  );
}

export function ImportFaqCsvDialog({ orgId, onClose }: ImportFaqCsvDialogProps) {
  const t = useTranslations('Knowledge.import');
  const tRules = useTranslations('Forms.validation');
  const importCsv = useImportFaqCsv(orgId);

  const schema = useMemo(
    () => z.object({ file: z.instanceof(File, { error: tRules('required') }) }),
    [tRules],
  );

  const { form, submit, submitError } = useApiForm(schema, { defaultValues: { file: undefined } });
  const { errors, isSubmitting, isSubmitted } = form.formState;

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      form.setValue('file', file, { shouldValidate: isSubmitted });
    } else {
      form.resetField('file');
    }
  }

  const onSubmit = submit(async ({ file }) => {
    await importCsv.mutateAsync(file);
    onClose();
  });

  return (
    <FormDialog
      title={t('csv.title')}
      onClose={onClose}
      onSubmit={onSubmit}
      error={submitError ? <ImportCsvError error={submitError} /> : null}
      pending={isSubmitting}
      cancelLabel={t('cancel')}
      submitLabel={t('submit')}
    >
      <Field label={t('csv.label')} hint={t('csv.hint')} error={errors.file?.message}>
        {(control) => (
          <input
            {...control}
            data-autofocus
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className={`${inputClassName} py-2`}
          />
        )}
      </Field>
      <button
        type="button"
        onClick={downloadFaqCsvTemplate}
        className={`${secondaryButtonClassName} gap-2 self-start`}
      >
        <LuDownload aria-hidden="true" className="size-4" />
        {t('csv.template')}
      </button>
    </FormDialog>
  );
}
