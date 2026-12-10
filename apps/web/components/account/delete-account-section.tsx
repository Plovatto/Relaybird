'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PasswordConfirmDialog } from '@/components/dialog/password-confirm-dialog';
import { useSession } from '@/components/session/session-context';
import { dangerOutlineButtonClassName } from '@/components/settings/button-styles';
import { SettingsCard } from '@/components/settings/settings-card';
import { Link, useRouter } from '@/i18n/navigation';
import { ApiError } from '@/lib/api/api-error';
import { useDeleteAccount } from '@/lib/api/profile';

export function DeleteAccountSection() {
  const t = useTranslations('Account.deleteAccount');
  const router = useRouter();
  const { memberships, switchOrganization } = useSession();
  const deleteAccount = useDeleteAccount();
  const [open, setOpen] = useState(false);
  const [ownerBlocked, setOwnerBlocked] = useState(false);

  const ownedOrganizations = memberships
    .filter((membership) => membership.role === 'owner')
    .map((membership) => membership.organization);

  const confirm = async (password: string) => {
    try {
      await deleteAccount.mutateAsync(password);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'OWNER_REQUIRED') {
        setOwnerBlocked(true);
        return;
      }
      throw error;
    }
    router.push('/');
  };

  return (
    <SettingsCard title={t('title')} description={t('description')} tone="danger">
      {ownerBlocked ? (
        <div
          role="alert"
          className="border-border bg-muted flex flex-col gap-3 rounded-md border p-4 text-sm"
        >
          <p className="font-medium">{t('ownerTitle')}</p>
          <p>{t('ownerDescription')}</p>
          <ul className="flex flex-col gap-1">
            {ownedOrganizations.map((organization) => (
              <li key={organization.id}>
                <Link
                  href="/app/settings/organization"
                  onClick={() => switchOrganization(organization.id)}
                  className="focus-visible:ring-ring inline-flex min-h-11 items-center font-medium underline focus-visible:ring-2 focus-visible:outline-none"
                >
                  {t('ownerLink', { name: organization.name })}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => {
          setOwnerBlocked(false);
          setOpen(true);
        }}
        className={`${dangerOutlineButtonClassName} sm:self-start`}
      >
        {t('open')}
      </button>
      {open ? (
        <PasswordConfirmDialog
          title={t('dialogTitle')}
          description={t('dialogDescription')}
          confirmLabel={t('confirm')}
          destructive
          onConfirm={confirm}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </SettingsCard>
  );
}
