'use client';

import type { components } from '@relaybird/api-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { unwrap } from './unwrap';

export type WidgetSettings = components['schemas']['WidgetSettings'];
export type WidgetSettingsBody = components['schemas']['WidgetSettingsBody'];
export type WidgetInstallation = WidgetSettings['installations'][number];

export const widgetKey = (orgId: string) => [orgId, 'widget'] as const;

export function useWidgetSettings(orgId: string) {
  return useQuery({
    queryKey: widgetKey(orgId),
    queryFn: async () =>
      unwrap(await apiClient.GET('/api/orgs/{orgId}/widget', { params: { path: { orgId } } })),
  });
}

export function useSaveWidgetSettings(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: WidgetSettingsBody) =>
      unwrap(
        await apiClient.PUT('/api/orgs/{orgId}/widget', { params: { path: { orgId } }, body }),
      ),
    onSuccess: (settings) => {
      queryClient.setQueryData(widgetKey(orgId), settings);
    },
  });
}

export function useRotateWidgetKey(orgId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () =>
      unwrap(
        await apiClient.POST('/api/orgs/{orgId}/widget/rotate-key', {
          params: { path: { orgId } },
        }),
      ),
    onSuccess: (settings) => {
      queryClient.setQueryData(widgetKey(orgId), settings);
    },
  });
}
