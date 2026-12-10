'use client';

import { useLocale } from 'next-intl';
import { useCallback } from 'react';
import { apiClient } from '@/lib/api/client';

export function useSyncProfileLocale() {
  const pageLocale = useLocale() as 'pt' | 'en';

  return useCallback(
    async (profileLocale?: 'pt' | 'en') => {
      if (profileLocale === pageLocale) {
        return;
      }
      try {
        await apiClient.PATCH('/api/me', { body: { locale: pageLocale } });
      } catch {
        return;
      }
    },
    [pageLocale],
  );
}
