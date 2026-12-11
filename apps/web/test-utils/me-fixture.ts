import type { Membership, PermissionKey } from '@/components/session/session-context';
import type { MeResponse } from '@/lib/api/use-me';

type Role = Membership['role'];

const AGENT_PERMISSIONS: PermissionKey[] = [
  'documents:read',
  'assistant:test',
  'conversations:read',
  'conversations:handle',
  'analytics:read',
];

const ADMIN_PERMISSIONS: PermissionKey[] = [
  ...AGENT_PERMISSIONS,
  'documents:write',
  'assistant:read',
  'assistant:write',
  'widget:write',
  'org:read',
  'org:write',
  'members:read',
  'members:write',
  'audit:read',
  'webhooks:write',
];

const PERMISSIONS_BY_ROLE: Record<Role, PermissionKey[]> = {
  agent: AGENT_PERMISSIONS,
  admin: ADMIN_PERMISSIONS,
  owner: [...ADMIN_PERMISSIONS, 'org:delete', 'org:transfer'],
};

export function buildMembership(
  role: Role,
  id = 'org-1',
  name = 'Acme',
  isDemo = false,
): Membership {
  return {
    membershipId: `membership-${id}`,
    displayName: 'Ana Souza',
    organization: {
      id,
      name,
      slug: name.toLowerCase(),
      timezone: 'America/Sao_Paulo',
      defaultLocale: 'en',
      plan: 'free',
      isDemo,
    },
    membershipId: 'mem-1',
    displayName: 'Ana Souza',
    role,
    permissions: PERMISSIONS_BY_ROLE[role],
  };
}

export function buildMe(
  memberships: Membership[] = [buildMembership('owner')],
  isDemo = false,
): MeResponse {
  return {
    user: {
      id: 'user-1',
      email: 'ana@example.com',
      name: 'Ana Souza',
      locale: 'en',
      theme: 'system',
      isDemo,
    },
    memberships,
  };
}
