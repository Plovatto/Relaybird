'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/dialog/confirm-dialog';
import { FormError } from '@/components/forms/form-error';
import { type Membership, useSession } from '@/components/session/session-context';
import {
  type AssignableRole,
  type Member,
  useChangeMemberRole,
  useRemoveMember,
} from '@/lib/api/members';
import { canManageMember } from '@/lib/members/can-manage-member';

const ASSIGNABLE_ROLES: readonly AssignableRole[] = ['admin', 'agent'];

const cellClassName = 'px-3 py-2 text-left align-middle';
const controlClassName =
  'border-border bg-background focus-visible:ring-ring min-h-11 rounded-md border px-2 text-sm focus-visible:ring-2 focus-visible:outline-none';

type MembersTableProps = Readonly<{
  organization: Membership['organization'];
  actorRole: Membership['role'];
  members: readonly Member[];
}>;

export function MembersTable({ organization, actorRole, members }: MembersTableProps) {
  const t = useTranslations('Team');
  const tRoles = useTranslations('Roles');
  const format = useFormatter();
  const { user } = useSession();
  const changeRole = useChangeMemberRole(organization.id);
  const removeMember = useRemoveMember(organization.id);
  const [removing, setRemoving] = useState<Member | undefined>(undefined);

  return (
    <>
      <FormError error={changeRole.error} />
      <div className="border-border overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <caption className="sr-only">{t('caption')}</caption>
          <thead className="bg-muted text-muted-foreground">
            <tr>
              <th scope="col" className={cellClassName}>
                {t('name')}
              </th>
              <th scope="col" className={cellClassName}>
                {t('email')}
              </th>
              <th scope="col" className={cellClassName}>
                {t('role')}
              </th>
              <th scope="col" className={cellClassName}>
                {t('joined')}
              </th>
              <th scope="col" className={cellClassName}>
                <span className="sr-only">{t('actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => {
              const manageable = canManageMember(actorRole, member.role, member.userId === user.id);

              return (
                <tr key={member.id} className="border-border border-t">
                  <th scope="row" className={`${cellClassName} font-medium`}>
                    {member.name}
                  </th>
                  <td className={cellClassName}>{member.email}</td>
                  <td className={cellClassName}>
                    {manageable ? (
                      <select
                        aria-label={t('roleOf', { name: member.name })}
                        value={member.role}
                        disabled={changeRole.isPending}
                        onChange={(event) =>
                          changeRole.mutate({
                            memberId: member.id,
                            role: event.target.value as AssignableRole,
                          })
                        }
                        className={controlClassName}
                      >
                        {ASSIGNABLE_ROLES.map((role) => (
                          <option key={role} value={role}>
                            {tRoles(role)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      tRoles(member.role)
                    )}
                  </td>
                  <td className={cellClassName}>
                    {format.dateTime(new Date(member.joinedAt), {
                      dateStyle: 'medium',
                      timeZone: organization.timezone,
                    })}
                  </td>
                  <td className={`${cellClassName} text-right`}>
                    {manageable ? (
                      <button
                        type="button"
                        aria-label={t('removeNamed', { name: member.name })}
                        onClick={() => setRemoving(member)}
                        className={`${controlClassName} font-medium text-red-700 dark:text-red-300`}
                      >
                        {t('remove')}
                      </button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {removing ? (
        <ConfirmDialog
          title={t('removeTitle')}
          description={t('removeDescription', { name: removing.name })}
          confirmLabel={t('removeConfirm')}
          destructive
          onConfirm={() => removeMember.mutateAsync(removing.id)}
          onClose={() => setRemoving(undefined)}
        />
      ) : null}
    </>
  );
}
