'use client';

import type { components } from '@relaybird/api-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { unwrap, unwrapEmpty } from './unwrap';

export type Invite = components['schemas']['InviteListResponse']['items'][number];
export type InviteRole = Invite['role'];
export type InviteInput = Readonly<{ role: InviteRole; label?: string }>;
export type CreatedInvite = components['schemas']['CreateInviteResponse'];

const invitesKey = (orgId: string) => [orgId, 'invites'] as const;

export function useInvites(orgId: string) {
  return useQuery({
    queryKey: invitesKey(orgId),
    queryFn: async () =>
      unwrap(await apiClient.GET('/api/orgs/{orgId}/invites', { params: { path: { orgId } } })),
  });
}

export function useCreateInvite(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: InviteInput) =>
      unwrap(
        await apiClient.POST('/api/orgs/{orgId}/invites', {
          params: { path: { orgId } },
          body,
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: invitesKey(orgId) }),
  });
}

export function useRevokeInvite(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (inviteId: string) =>
      unwrapEmpty(
        await apiClient.DELETE('/api/orgs/{orgId}/invites/{id}', {
          params: { path: { orgId, id: inviteId } },
        }),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: invitesKey(orgId) }),
  });
}

export type InvitePreview = components['schemas']['InvitePreviewResponse'];
export type AcceptedInvite = components['schemas']['AcceptInviteResponse'];

export function useInvitePreview(token: string) {
  return useQuery({
    queryKey: ['invite-preview', token] as const,
    queryFn: async () =>
      unwrap(await apiClient.GET('/api/invites/{token}', { params: { path: { token } } })),
  });
}

export function useAcceptInvite(token: string) {
  return useMutation({
    mutationFn: async () =>
      unwrap(await apiClient.POST('/api/invites/{token}/accept', { params: { path: { token } } })),
  });
}
