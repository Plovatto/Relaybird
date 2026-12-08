'use client';

import type { components, paths } from '@relaybird/api-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { unwrap, unwrapEmpty } from './unwrap';
import { ME_QUERY_KEY, type MeResponse } from './use-me';

export type Organization = components['schemas']['Organization'];
export type UpdateOrganizationBody = NonNullable<
  paths['/api/orgs/{orgId}']['patch']['requestBody']
>['content']['application/json'];

export type TransferOwnershipBody = components['schemas']['TransferOwnershipBody'];
export type DeleteOrganizationBody = components['schemas']['DeleteOrganizationBody'];

const organizationKey = (orgId: string) => [orgId, 'organization'] as const;

export function useOrganization(orgId: string) {
  return useQuery({
    queryKey: organizationKey(orgId),
    queryFn: async () =>
      unwrap(await apiClient.GET('/api/orgs/{orgId}', { params: { path: { orgId } } })),
  });
}

export function useUpdateOrganization(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: UpdateOrganizationBody) =>
      unwrap(await apiClient.PATCH('/api/orgs/{orgId}', { params: { path: { orgId } }, body })),
    onSuccess: (organization) => {
      queryClient.setQueryData(organizationKey(orgId), organization);
      queryClient.setQueryData<MeResponse>(ME_QUERY_KEY, (me) =>
        me
          ? {
              ...me,
              memberships: me.memberships.map((membership) =>
                membership.organization.id === organization.id
                  ? { ...membership, organization }
                  : membership,
              ),
            }
          : me,
      );
    },
  });
}

export function useCreateOrganization() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (name: string) =>
      unwrap(await apiClient.POST('/api/orgs', { body: { name } })),
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ME_QUERY_KEY });
    },
  });
}

export function useTransferOwnership(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: TransferOwnershipBody) =>
      unwrapEmpty(
        await apiClient.POST('/api/orgs/{orgId}/transfer-ownership', {
          params: { path: { orgId } },
          body,
        }),
      ),
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ME_QUERY_KEY });
      await queryClient.invalidateQueries({ queryKey: [orgId] });
    },
  });
}

export function useDeleteOrganization(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: DeleteOrganizationBody) =>
      unwrapEmpty(
        await apiClient.DELETE('/api/orgs/{orgId}', { params: { path: { orgId } }, body }),
      ),
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ME_QUERY_KEY });
      queryClient.removeQueries({ queryKey: [orgId] });
    },
  });
}
