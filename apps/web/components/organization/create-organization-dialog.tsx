'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { z } from 'zod';
import { SIGNUP_LIMITS } from '@/components/auth/signup-form';
import { FormDialog } from '@/components/dialog/form-dialog';
import { FormError } from '@/components/forms/form-error';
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
    <FormDialog
      title={t('title')}
      onClose={onClose}
      onSubmit={onSubmit}
      error={<FormError error={submitError} />}
      pending={isSubmitting}
      cancelLabel={t('cancel')}
      submitLabel={t('submit')}
    >
      <TextField
        label={t('name')}
        autoComplete="organization"
        {...form.register('name')}
        error={errors.name?.message}
      />
    </FormDialog>
  );
}
