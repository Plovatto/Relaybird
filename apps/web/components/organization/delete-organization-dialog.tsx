'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PasswordConfirmDialog } from '@/components/dialog/password-confirm-dialog';
import { TextField } from '@/components/forms/text-field';
import type { Membership } from '@/components/session/session-context';
import { useDeleteOrganization } from '@/lib/api/organizations';

type DeleteOrganizationDialogProps = Readonly<{
  organization: Membership['organization'];
  onClose: () => void;
}>;

export function DeleteOrganizationDialog({ organization, onClose }: DeleteOrganizationDialogProps) {
  const t = useTranslations('DangerZone');
  const deleteOrganization = useDeleteOrganization(organization.id);
  const [typedName, setTypedName] = useState('');

  return (
    <PasswordConfirmDialog
      title={t('deleteTitle')}
      description={t('deleteDescription', { name: organization.name })}
      confirmLabel={t('deleteConfirm')}
      destructive
      confirmDisabled={typedName !== organization.name}
      onConfirm={(password) => deleteOrganization.mutateAsync({ name: typedName, password })}
      onClose={onClose}
    >
      <TextField
        label={t('typeName', { name: organization.name })}
        autoComplete="off"
        value={typedName}
        onChange={(event) => setTypedName(event.target.value)}
      />
    </PasswordConfirmDialog>
  );
}
