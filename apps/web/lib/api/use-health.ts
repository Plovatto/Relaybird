'use client';

import type { components } from '@relaybird/api-types';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import { unwrap } from './unwrap';

export type HealthResponse = components['schemas']['HealthResponse'];

export const HEALTH_QUERY_KEY = ['health'] as const;

const SERVICE_UNAVAILABLE = 503;

async function fetchHealth(): Promise<HealthResponse> {
  const result = await apiClient.GET('/health');
  if (result.response.status === SERVICE_UNAVAILABLE && result.error !== undefined) {
    return result.error;
  }
  return unwrap(result);
}

export function useHealth() {
  return useQuery({ queryKey: HEALTH_QUERY_KEY, queryFn: fetchHealth });
}
