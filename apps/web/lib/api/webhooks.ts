'use client';

import type { components } from '@relaybird/api-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from './api-error';
import { apiClient } from './client';
import { unwrap, unwrapEmpty } from './unwrap';

export type WebhookEndpoint = components['schemas']['WebhookEndpoint'];
export type WebhookEventType = WebhookEndpoint['events'][number];
export type CreateWebhookInput = components['schemas']['CreateWebhookBody'];
export type UpdateWebhookInput = components['schemas']['UpdateWebhookBody'];
export type CreatedWebhook = components['schemas']['CreateWebhookResponse'];

const URL_BLOCKED_REASONS = [
  'invalid',
  'scheme',
  'port',
  'credentials',
  'private_address',
  'unresolvable',
] as const;

export type UrlBlockedReason = (typeof URL_BLOCKED_REASONS)[number];

export function readUrlBlockedReason(error: unknown): UrlBlockedReason | undefined {
  if (!(error instanceof ApiError) || error.code !== 'URL_BLOCKED') {
    return undefined;
  }
  return URL_BLOCKED_REASONS.find((reason) => reason === error.details.reason) ?? 'invalid';
}

const webhooksKey = (orgId: string) => [orgId, 'webhooks'] as const;

export function useWebhooks(orgId: string) {
  return useQuery({
    queryKey: webhooksKey(orgId),
    queryFn: async () =>
      unwrap(await apiClient.GET('/api/orgs/{orgId}/webhooks', { params: { path: { orgId } } })),
  });
}

export function useCreateWebhook(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: CreateWebhookInput) =>
      unwrap(
        await apiClient.POST('/api/orgs/{orgId}/webhooks', {
          params: { path: { orgId } },
          body,
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: webhooksKey(orgId) }),
  });
}

export function useUpdateWebhook(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateWebhookInput }) =>
      unwrap(
        await apiClient.PATCH('/api/orgs/{orgId}/webhooks/{id}', {
          params: { path: { orgId, id } },
          body,
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: webhooksKey(orgId) }),
  });
}

export function useRotateWebhookSecret(orgId: string) {
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.POST('/api/orgs/{orgId}/webhooks/{id}/rotate-secret', {
          params: { path: { orgId, id } },
        }),
      ),
  });
}

export function useDeleteWebhook(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) =>
      unwrapEmpty(
        await apiClient.DELETE('/api/orgs/{orgId}/webhooks/{id}', {
          params: { path: { orgId, id } },
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: webhooksKey(orgId) }),
  });
}
