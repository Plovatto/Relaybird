'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { z } from 'zod';
import { SIGNUP_LIMITS } from '@/components/auth/signup-form';
import { Dialog } from '@/components/dialog/dialog';
import { FormError } from '@/components/forms/form-error';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import { useSession } from '@/components/session/session-context';
import { useCreateOrganization } from '@/lib/api/organizations';

type CreateOrganizationDialogProps = Readonly<{ onClose: () => void }>;

export function CreateOrganizationDialog({ onClose }: CreateOrganizationDialogProps) {
  const t = useTranslations('CreateOrganization');
  const rules = useFieldRules();
  const { switchOrganization } = useSession();
  const createOrganization = useCreateOrganization();

  const schema = useMemo(
    () =>
      z.object({
        name: rules.text(SIGNUP_LIMITS.organizationName.min, SIGNUP_LIMITS.organizationName.max),
      }),
    [rules],
  );

  const { form, submit, submitError } = useApiForm(schema, { defaultValues: { name: '' } });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = submit(async ({ name }) => {
    const organization = await createOrganization.mutateAsync(name);
    switchOrganization(organization.id);
    onClose();
  });

  return (
    <Dialog title={t('title')} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          label={t('name')}
          autoComplete="organization"
          {...form.register('name')}
          error={errors.name?.message}
        />
        <FormError error={submitError} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="border-border hover:bg-muted focus-visible:ring-ring inline-flex min-h-11 items-center justify-center rounded-md border px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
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
