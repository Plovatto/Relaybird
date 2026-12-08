'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/dialog/confirm-dialog';
import type { Membership } from '@/components/session/session-context';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { type Invite, useInvites, useRevokeInvite } from '@/lib/api/invites';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { controlClassName } from './control-class-name';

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
          className="border-border divide-border divide-y rounded-xl border"
        >
          {data.items.map((invite) => {
            const name = invite.label ?? t('noLabel');
            return (
              <li key={invite.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium">{name}</span>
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
                  className={`${controlClassName} font-medium text-red-700 dark:text-red-300`}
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
