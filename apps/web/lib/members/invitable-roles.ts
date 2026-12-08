import type { Membership } from '@/components/session/session-context';
import type { InviteRole } from '@/lib/api/invites';

const INVITABLE_ROLES: readonly InviteRole[] = ['admin', 'agent'];

export function invitableRoles(actorRole: Membership['role']): readonly InviteRole[] {
  return actorRole === 'owner' || actorRole === 'admin' ? INVITABLE_ROLES : [];
}
