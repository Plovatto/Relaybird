'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PasswordConfirmDialog } from '@/components/dialog/password-confirm-dialog';
import { SelectField } from '@/components/forms/select-field';
import type { Membership } from '@/components/session/session-context';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { useMembers } from '@/lib/api/members';
import { useTransferOwnership } from '@/lib/api/organizations';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';

type TransferOwnershipDialogProps = Readonly<{
  organization: Membership['organization'];
  onClose: () => void;
}>;

export function TransferOwnershipDialog({ organization, onClose }: TransferOwnershipDialogProps) {
  const t = useTranslations('DangerZone');
  const getMessage = useApiErrorMessage();
  const { data, error, refetch } = useMembers(organization.id);
  const transfer = useTransferOwnership(organization.id);
  const [memberId, setMemberId] = useState('');
  const admins = data?.items.filter((member) => member.role === 'admin') ?? [];

  const picker = () => {
    if (error) {
      return <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />;
    }
    if (!data) {
      return <Skeleton />;
    }
    if (admins.length === 0) {
      return <p className="text-sm">{t('noAdmins')}</p>;
    }
    return (
      <SelectField
        label={t('newOwner')}
        value={memberId}
        onChange={(event) => setMemberId(event.target.value)}
      >
        <option value="">{t('chooseAdmin')}</option>
        {admins.map((admin) => (
          <option key={admin.id} value={admin.id}>
            {admin.name} ({admin.email})
          </option>
        ))}
      </SelectField>
    );
  };

  return (
    <PasswordConfirmDialog
      title={t('transferTitle')}
      description={t('transferDescription', { name: organization.name })}
      confirmLabel={t('transferConfirm')}
      destructive
      confirmDisabled={memberId === ''}
      onConfirm={(password) => transfer.mutateAsync({ memberId, password })}
      onClose={onClose}
    >
      {picker()}
    </PasswordConfirmDialog>
  );
}
