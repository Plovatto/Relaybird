'use client';

import type { components } from '@relaybird/api-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { unwrap, unwrapEmpty } from './unwrap';

export type SessionItem = components['schemas']['SessionListResponse']['items'][number];

export const SESSIONS_QUERY_KEY = ['sessions'] as const;

export function useSessions() {
  return useQuery({
    queryKey: SESSIONS_QUERY_KEY,
    queryFn: async () => unwrap(await apiClient.GET('/api/me/sessions')),
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) =>
      unwrapEmpty(await apiClient.DELETE('/api/me/sessions/{id}', { params: { path: { id } } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SESSIONS_QUERY_KEY }),
  });
}

export function useRevokeOtherSessions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => unwrapEmpty(await apiClient.DELETE('/api/me/sessions')),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SESSIONS_QUERY_KEY }),
  });
}
