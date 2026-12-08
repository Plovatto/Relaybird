'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { RequirePermission } from '@/components/session/require-permission';
import { type Membership, useCan, useCurrentOrg } from '@/components/session/session-context';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { useMembers } from '@/lib/api/members';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { invitableRoles } from '@/lib/members/invitable-roles';
import { InviteDialog } from './invite-dialog';
import { MembersTable } from './members-table';
import { PendingInvites } from './pending-invites';

function TeamMembers({ membership }: Readonly<{ membership: Membership }>) {
  const t = useTranslations('Team');
  const getMessage = useApiErrorMessage();
  const { data, error, refetch } = useMembers(membership.organization.id);

  if (data) {
    return data.items.length === 0 ? (
      <EmptyState title={t('emptyTitle')} description={t('emptyDescription')} />
    ) : (
      <MembersTable
        organization={membership.organization}
        actorRole={membership.role}
        members={data.items}
      />
    );
  }
  if (error) {
    return <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />;
  }
  return <Skeleton />;
}

function InviteMemberButton({ membership }: Readonly<{ membership: Membership }>) {
  const t = useTranslations('Invites');
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="bg-primary text-primary-foreground focus-visible:ring-ring inline-flex min-h-11 items-center justify-center rounded-md px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        {t('inviteMember')}
      </button>
      {open ? (
        <InviteDialog
          orgId={membership.organization.id}
          roles={invitableRoles(membership.role)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

export function TeamPage() {
  const t = useTranslations('Team');
  const currentOrg = useCurrentOrg();
  const canInvite = useCan('members:write');

  return (
    <RequirePermission permission="members:read">
      <section aria-labelledby="team-title" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h1 id="team-title" className="text-xl font-semibold">
            {t('title')}
          </h1>
          {currentOrg && canInvite ? <InviteMemberButton membership={currentOrg} /> : null}
        </div>
        {currentOrg ? <TeamMembers membership={currentOrg} /> : null}
        {currentOrg && canInvite ? <PendingInvites organization={currentOrg.organization} /> : null}
      </section>
    </RequirePermission>
  );
}
