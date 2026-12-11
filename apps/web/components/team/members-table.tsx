'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/dialog/confirm-dialog';
import { FormError } from '@/components/forms/form-error';
import { type Membership, useSession } from '@/components/session/session-context';
import { dangerOutlineButtonClassName } from '@/components/forms/button-styles';
import {
  type AssignableRole,
  type Member,
  useChangeMemberRole,
  useRemoveMember,
} from '@/lib/api/members';
import { cn } from '@/lib/cn';
import { canManageMember } from '@/lib/members/can-manage-member';
import { controlClassName } from './control-class-name';

const ASSIGNABLE_ROLES: readonly AssignableRole[] = ['admin', 'agent'];

const cellClassName = 'min-w-0 px-3 py-2 text-left align-middle max-sm:p-0';
const textCellClassName = cn(cellClassName, 'max-w-56 truncate');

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
      <div className="border-border bg-card overflow-x-auto rounded-xl border">
        <table className="w-full text-sm max-sm:block">
          <caption className="sr-only">{t('caption')}</caption>
          <thead className="bg-muted text-muted-foreground max-sm:sr-only">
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
          <tbody className="max-sm:block">
            {members.map((member) => {
              const manageable = canManageMember(actorRole, member.role, member.userId === user.id);

              return (
                <tr
                  key={member.id}
                  className="border-border border-t max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-center max-sm:gap-x-3 max-sm:gap-y-1 max-sm:p-4"
                >
                  <th
                    scope="row"
                    title={member.name}
                    className={cn(
                      textCellClassName,
                      'font-medium max-sm:col-start-1 max-sm:row-start-1 max-sm:max-w-none',
                    )}
                  >
                    {member.name}
                  </th>
                  <td
                    title={member.email}
                    className={cn(
                      textCellClassName,
                      'max-sm:text-muted-foreground max-sm:col-start-1 max-sm:row-start-2 max-sm:max-w-none',
                    )}
                  >
                    {member.email}
                  </td>
                  <td
                    className={cn(
                      cellClassName,
                      'max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1',
                    )}
                  >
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
                  <td
                    className={cn(
                      cellClassName,
                      'max-sm:text-muted-foreground max-sm:col-start-1 max-sm:row-start-3 max-sm:mt-2',
                    )}
                  >
                    <span className="mr-1 sm:hidden">{t('joined')}</span>
                    {format.dateTime(new Date(member.joinedAt), {
                      dateStyle: 'medium',
                      timeZone: organization.timezone,
                    })}
                  </td>
                  <td
                    className={cn(
                      cellClassName,
                      'text-right max-sm:col-start-2 max-sm:row-start-3 max-sm:mt-2',
                    )}
                  >
                    {manageable ? (
                      <button
                        type="button"
                        aria-label={t('removeNamed', { name: member.name })}
                        onClick={() => setRemoving(member)}
                        className={dangerOutlineButtonClassName}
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
