'use client';

import type { components } from '@relaybird/api-types';
import { type QueryClient, useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import { unwrap } from './unwrap';

export type MeResponse = components['schemas']['MeResponse'];
export type Membership = MeResponse['memberships'][number];

export const ME_QUERY_KEY = ['me'] as const;

export function useMe() {
  return useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: async () => unwrap(await apiClient.GET('/api/me')),
  });
}

export async function refetchMe(queryClient: QueryClient): Promise<boolean> {
  await queryClient.refetchQueries({ queryKey: ME_QUERY_KEY });
  return queryClient.getQueryState(ME_QUERY_KEY)?.status === 'success';
}
