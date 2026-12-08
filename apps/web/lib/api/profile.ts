'use client';

import type { paths } from '@relaybird/api-types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import { unwrap, unwrapEmpty } from './unwrap';
import { ME_QUERY_KEY, type MeResponse } from './use-me';

export type UpdateProfileBody = NonNullable<
  paths['/api/me']['patch']['requestBody']
>['content']['application/json'];
export type ChangePasswordBody = NonNullable<
  paths['/api/me/password']['post']['requestBody']
>['content']['application/json'];

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: UpdateProfileBody) =>
      unwrap(await apiClient.PATCH('/api/me', { body })),
    onSuccess: ({ user }) => {
      queryClient.setQueryData<MeResponse>(ME_QUERY_KEY, (me) => (me ? { ...me, user } : me));
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (body: ChangePasswordBody) =>
      unwrap(await apiClient.POST('/api/me/password', { body })),
  });
}

export function useRegenerateRecoveryCodes() {
  return useMutation({
    mutationFn: async (password: string) =>
      unwrap(await apiClient.POST('/api/me/recovery-codes', { body: { password } })),
  });
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (password: string) =>
      unwrapEmpty(await apiClient.DELETE('/api/me', { body: { password } })),
    onSuccess: () => queryClient.clear(),
  });
}
