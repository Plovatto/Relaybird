'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/dialog/confirm-dialog';
import type { Membership } from '@/components/session/session-context';
import { dangerOutlineButtonClassName } from '@/components/forms/button-styles';
import { settingsListClassName } from '@/components/settings/button-styles';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { type Invite, useInvites, useRevokeInvite } from '@/lib/api/invites';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { cn } from '@/lib/cn';

type PendingInvitesProps = Readonly<{ organization: Membership['organization'] }>;

export function PendingInvites({ organization }: PendingInvitesProps) {
  const t = useTranslations('Invites');
  const tRoles = useTranslations('Roles');
  const format = useFormatter();
  const getMessage = useApiErrorMessage();
  const { data, error, refetch } = useInvites(organization.id);
  const revokeInvite = useRevokeInvite(organization.id);
  const [revoking, setRevoking] = useState<Invite | undefined>(undefined);

  const renderBody = () => {
    if (data) {
      return data.items.length === 0 ? (
        <EmptyState title={t('emptyTitle')} description={t('emptyDescription')} />
      ) : (
        <ul
          aria-label={t('pendingLabel')}
          className={cn(settingsListClassName, 'bg-card rounded-xl')}
        >
          {data.items.map((invite) => {
            const name = invite.label ?? t('noLabel');
            return (
              <li
                key={invite.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-col">
                  <span title={name} className="truncate text-sm font-medium">
                    {name}
                  </span>
                  <span className="text-muted-foreground text-sm">
                    {tRoles(invite.role)}
                    {' · '}
                    {t('expires', {
                      date: format.dateTime(new Date(invite.expiresAt), {
                        dateStyle: 'medium',
                        timeZone: organization.timezone,
                      }),
                    })}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setRevoking(invite)}
                  aria-label={t('revokeNamed', { name })}
                  className={dangerOutlineButtonClassName}
                >
                  {t('revoke')}
                </button>
              </li>
            );
          })}
        </ul>
      );
    }
    if (error) {
      return <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />;
    }
    return <Skeleton />;
  };

  return (
    <section aria-labelledby="pending-invites-title" className="flex flex-col gap-3">
      <h2 id="pending-invites-title" className="text-lg font-semibold">
        {t('pendingTitle')}
      </h2>
      {renderBody()}
      {revoking ? (
        <ConfirmDialog
          title={t('revokeTitle')}
          description={t('revokeDescription')}
          confirmLabel={t('revokeConfirm')}
          destructive
          onConfirm={() => revokeInvite.mutateAsync(revoking.id)}
          onClose={() => setRevoking(undefined)}
        />
      ) : null}
    </section>
  );
}
