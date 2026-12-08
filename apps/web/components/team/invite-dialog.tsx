'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { z } from 'zod';
import { Dialog } from '@/components/dialog/dialog';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { FormError } from '@/components/forms/form-error';
import { SelectField } from '@/components/forms/select-field';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import { type CreatedInvite, type InviteRole, useCreateInvite } from '@/lib/api/invites';
import { InviteLink } from './invite-link';

const INVITE_LABEL_MAX_LENGTH = 60;

type InviteDialogProps = Readonly<{
  orgId: string;
  roles: readonly InviteRole[];
  onClose: () => void;
}>;

export function InviteDialog({ orgId, roles, onClose }: InviteDialogProps) {
  const t = useTranslations('Invites');
  const tRoles = useTranslations('Roles');
  const rules = useFieldRules();
  const createInvite = useCreateInvite(orgId);
  const [created, setCreated] = useState<CreatedInvite | undefined>(undefined);

  const schema = useMemo(
    () =>
      z.object({
        role: z.enum(['admin', 'agent']),
        label: z.union([z.literal(''), rules.text(1, INVITE_LABEL_MAX_LENGTH)]),
      }),
    [rules],
  );

  const { form, submit, submitError } = useApiForm(schema, {
    defaultValues: { role: roles[0] ?? 'agent', label: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = submit(async ({ role, label }) => {
    setCreated(await createInvite.mutateAsync({ role, ...(label ? { label } : {}) }));
  });

  if (created) {
    return (
      <Dialog title={t('linkTitle')} onClose={onClose}>
        <div className="flex flex-col gap-4">
          <InviteLink url={created.url} />
          <button type="button" onClick={onClose} className={secondaryButtonClassName}>
            {t('done')}
          </button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog title={t('dialogTitle')} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <SelectField label={t('role')} {...form.register('role')} error={errors.role?.message}>
          {roles.map((role) => (
            <option key={role} value={role}>
              {tRoles(role)}
            </option>
          ))}
        </SelectField>
        <TextField
          label={t('label')}
          hint={t('labelHint')}
          autoComplete="off"
          {...form.register('label')}
          error={errors.label?.message}
        />
        <FormError error={submitError} />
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
