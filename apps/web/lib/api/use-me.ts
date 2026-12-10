'use client';

import type { components } from '@relaybird/api-types';
import { useQuery } from '@tanstack/react-query';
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
