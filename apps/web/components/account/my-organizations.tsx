'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/dialog/confirm-dialog';
import { type Membership, useSession } from '@/components/session/session-context';
import { useLeaveOrganization } from '@/lib/api/members';

export function MyOrganizations() {
  const t = useTranslations('MyOrganizations');
  const tRoles = useTranslations('Roles');
  const { memberships } = useSession();
  const leave = useLeaveOrganization();
  const [leaving, setLeaving] = useState<Membership | undefined>(undefined);

  return (
    <section aria-labelledby="my-organizations-title" className="flex flex-col gap-4">
      <h2 id="my-organizations-title" className="text-lg font-semibold">
        {t('title')}
      </h2>
      <ul className="border-border divide-border divide-y rounded-xl border">
        {memberships.map((membership) => (
          <li
            key={membership.organization.id}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
          >
            <div className="flex flex-col">
              <span className="font-medium">{membership.organization.name}</span>
              <span className="text-muted-foreground text-sm">{tRoles(membership.role)}</span>
            </div>
            {membership.role === 'owner' ? null : (
              <button
                type="button"
                aria-label={t('leaveNamed', { name: membership.organization.name })}
                onClick={() => setLeaving(membership)}
                className="border-border focus-visible:ring-ring min-h-11 rounded-md border px-4 text-sm font-medium text-red-700 focus-visible:ring-2 focus-visible:outline-none dark:text-red-300"
              >
                {t('leave')}
              </button>
            )}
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
    </section>
  );
}
