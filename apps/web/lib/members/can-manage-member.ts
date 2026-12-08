import type { Membership } from '@/components/session/session-context';

type Role = Membership['role'];

export function canManageMember(actorRole: Role, targetRole: Role, isSelf: boolean): boolean {
  if (isSelf || targetRole === 'owner') {
    return false;
  }
  return actorRole === 'owner' || (actorRole === 'admin' && targetRole === 'agent');
}
