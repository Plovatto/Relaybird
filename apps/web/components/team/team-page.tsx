'use client';

import { useTranslations } from 'next-intl';
import { RequirePermission } from '@/components/session/require-permission';
import { type Membership, useCurrentOrg } from '@/components/session/session-context';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { useMembers } from '@/lib/api/members';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { MembersTable } from './members-table';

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

export function TeamPage() {
  const t = useTranslations('Team');
  const currentOrg = useCurrentOrg();

  return (
    <RequirePermission permission="members:read">
      <section aria-labelledby="team-title" className="flex flex-col gap-4">
        <h1 id="team-title" className="text-xl font-semibold">
          {t('title')}
        </h1>
        {currentOrg ? <TeamMembers membership={currentOrg} /> : null}
      </section>
    </RequirePermission>
  );
}
