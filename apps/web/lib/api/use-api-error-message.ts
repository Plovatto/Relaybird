'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { ApiError } from './api-error';
import { isKnownErrorCode, NETWORK_ERROR_CODE, UNKNOWN_ERROR_CODE } from './error-codes';

export function useApiErrorMessage() {
  const t = useTranslations('Errors');

  return useCallback(
    (error: unknown): string => {
      const code = error instanceof ApiError ? error.code : UNKNOWN_ERROR_CODE;
      const known = isKnownErrorCode(code) || code === NETWORK_ERROR_CODE;
      return t(known ? code : UNKNOWN_ERROR_CODE);
    },
    [t],
  );
}
