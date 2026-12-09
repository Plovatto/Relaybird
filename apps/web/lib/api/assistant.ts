'use client';

import type { components } from '@relaybird/api-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { unwrap } from './unwrap';

export type AssistantSettings = components['schemas']['AssistantSettings'];
export type PlaygroundBody = components['schemas']['AssistantPlaygroundBody'];
export type PlaygroundResult = components['schemas']['AssistantPlaygroundResponse'];

export const assistantKey = (orgId: string) => [orgId, 'assistant'] as const;

export function useAssistantSettings(orgId: string) {
  return useQuery({
    queryKey: assistantKey(orgId),
    queryFn: async () =>
      unwrap(await apiClient.GET('/api/orgs/{orgId}/assistant', { params: { path: { orgId } } })),
  });
}

export function useUpdateAssistantSettings(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: AssistantSettings) =>
      unwrap(
        await apiClient.PUT('/api/orgs/{orgId}/assistant', { params: { path: { orgId } }, body }),
      ),
    onSuccess: (settings) => {
      queryClient.setQueryData(assistantKey(orgId), settings);
    },
  });
}

export function usePlaygroundAsk(orgId: string) {
  return useMutation({
    mutationFn: async (body: PlaygroundBody) =>
      unwrap(
        await apiClient.POST('/api/orgs/{orgId}/assistant/playground', {
          params: { path: { orgId } },
          body,
        }),
      ),
  });
}
