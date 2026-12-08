'use client';

import type { components } from '@relaybird/api-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { unwrap, unwrapEmpty } from './unwrap';
import { ME_QUERY_KEY } from './use-me';

export type Member = components['schemas']['MemberListResponse']['items'][number];
export type AssignableRole = components['schemas']['UpdateMemberRoleBody']['role'];

const membersKey = (orgId: string) => [orgId, 'members'] as const;

export function useMembers(orgId: string) {
  return useQuery({
    queryKey: membersKey(orgId),
    queryFn: async () =>
      unwrap(await apiClient.GET('/api/orgs/{orgId}/members', { params: { path: { orgId } } })),
  });
}

export function useChangeMemberRole(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ memberId, role }: Readonly<{ memberId: string; role: AssignableRole }>) =>
      unwrap(
        await apiClient.PATCH('/api/orgs/{orgId}/members/{memberId}', {
          params: { path: { orgId, memberId } },
          body: { role },
        }),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: membersKey(orgId) }),
  });
}

export function useRemoveMember(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (memberId: string) =>
      unwrapEmpty(
        await apiClient.DELETE('/api/orgs/{orgId}/members/{memberId}', {
          params: { path: { orgId, memberId } },
        }),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: membersKey(orgId) }),
  });
}

export function useLeaveOrganization() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orgId: string) =>
      unwrapEmpty(
        await apiClient.POST('/api/orgs/{orgId}/members/me/leave', {
          params: { path: { orgId } },
        }),
      ),
    onSuccess: async (_data, orgId) => {
      queryClient.removeQueries({ queryKey: [orgId] });
      await queryClient.refetchQueries({ queryKey: ME_QUERY_KEY });
    },
  });
}
