'use client';

import { useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, useCallback, useContext, useMemo } from 'react';
import type { MeResponse } from '@/lib/api/use-me';
import { useStoredOrgId } from './use-stored-org-id';

export type Membership = MeResponse['memberships'][number];
export type PermissionKey = Membership['permissions'][number];

type Session = Readonly<{
  user: MeResponse['user'];
  memberships: readonly Membership[];
  currentMembership: Membership | undefined;
  switchOrganization: (organizationId: string) => void;
}>;

const SessionContext = createContext<Session | undefined>(undefined);

export function membershipCan(membership: Membership | undefined, key: PermissionKey): boolean {
  return membership?.permissions.includes(key) ?? false;
}

export function SessionProvider({
  me,
  children,
}: Readonly<{ me: MeResponse; children: ReactNode }>) {
  const queryClient = useQueryClient();
  const [storedId, setStoredId] = useStoredOrgId();
  const { user, memberships } = me;
  const currentMembership =
    memberships.find((membership) => membership.organization.id === storedId) ?? memberships[0];
  const currentId = currentMembership?.organization.id;

  const switchOrganization = useCallback(
    (organizationId: string) => {
      if (organizationId === currentId) {
        return;
      }
      if (currentId !== undefined) {
        queryClient.removeQueries({ queryKey: [currentId] });
      }
      setStoredId(organizationId);
    },
    [currentId, queryClient, setStoredId],
  );

  const value = useMemo(
    () => ({ user, memberships, currentMembership, switchOrganization }),
    [user, memberships, currentMembership, switchOrganization],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (session === undefined) {
    throw new Error('useSession must be used inside SessionProvider');
  }
  return session;
}

export function useCurrentOrg(): Membership | undefined {
  return useSession().currentMembership;
}

export function useCan(key: PermissionKey): boolean {
  return membershipCan(useCurrentOrg(), key);
}
