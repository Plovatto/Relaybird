'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/dialog/confirm-dialog';
import { type Membership, useSession } from '@/components/session/session-context';
import { dangerOutlineButtonClassName } from '@/components/forms/button-styles';
import { settingsListClassName } from '@/components/settings/button-styles';
import { SettingsCard } from '@/components/settings/settings-card';
import { useLeaveOrganization } from '@/lib/api/members';
import { DisplayNameForm } from './display-name-form';

export function MyOrganizations() {
  const t = useTranslations('MyOrganizations');
  const tRoles = useTranslations('Roles');
  const { user, memberships } = useSession();
  const leave = useLeaveOrganization();
  const [leaving, setLeaving] = useState<Membership | undefined>(undefined);

  return (
    <SettingsCard title={t('title')}>
      <ul className={settingsListClassName}>
        {memberships.map((membership) => (
          <li
            key={membership.organization.id}
            className="flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div className="flex min-w-0 flex-col">
              <span title={membership.organization.name} className="truncate font-medium">
                {membership.organization.name}
              </span>
              <span className="text-muted-foreground text-sm">{tRoles(membership.role)}</span>
            </div>
            {membership.role === 'owner' || user.isDemo ? null : (
              <button
                type="button"
                aria-label={t('leaveNamed', { name: membership.organization.name })}
                onClick={() => setLeaving(membership)}
                className={dangerOutlineButtonClassName}
              >
                {t('leave')}
              </button>
            )}
            {user.isDemo ? null : <DisplayNameForm membership={membership} />}
          </li>
        ))}
      </ul>
      {leaving ? (
        <ConfirmDialog
          title={t('leaveTitle')}
          description={t('leaveDescription', { name: leaving.organization.name })}
          confirmLabel={t('leaveConfirm')}
          destructive
          onConfirm={() => leave.mutateAsync(leaving.organization.id)}
          onClose={() => setLeaving(undefined)}
        />
      ) : null}
    </SettingsCard>
  );
}
