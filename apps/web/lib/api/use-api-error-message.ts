'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { ApiError } from './api-error';
import { isKnownErrorCode, NETWORK_ERROR_CODE, UNKNOWN_ERROR_CODE } from './error-codes';

const SECONDS_PER_MINUTE = 60;
const RETRY_CODES = ['ACCOUNT_LOCKED', 'RATE_LIMITED'] as const;

function getRetryCode(error: ApiError): (typeof RETRY_CODES)[number] | undefined {
  const seconds = error.details.retryAfterSeconds;
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) {
    return undefined;
  }
  return RETRY_CODES.find((code) => code === error.code);
}

function getPlanLimit(error: ApiError): { used: number; limit: number } | undefined {
  const { used, limit } = error.details;
  if (
    error.code !== 'PLAN_LIMIT_REACHED' ||
    typeof used !== 'number' ||
    typeof limit !== 'number'
  ) {
    return undefined;
  }
  return { used, limit };
}

export function useApiErrorMessage() {
  const t = useTranslations('Errors');
  const retry = useTranslations('RetryAfter');
  const planLimit = useTranslations('PlanLimit');

  return useCallback(
    (error: unknown): string => {
      if (error instanceof ApiError) {
        const retryCode = getRetryCode(error);
        if (retryCode) {
          const seconds = Number(error.details.retryAfterSeconds);
          return retry(retryCode, { minutes: Math.ceil(seconds / SECONDS_PER_MINUTE) });
        }
        const limits = getPlanLimit(error);
        if (limits) {
          return planLimit('PLAN_LIMIT_REACHED', limits);
        }
      }
      const code = error instanceof ApiError ? error.code : UNKNOWN_ERROR_CODE;
      const known = isKnownErrorCode(code) || code === NETWORK_ERROR_CODE;
      return t(known ? code : UNKNOWN_ERROR_CODE);
    },
    [t, retry, planLimit],
  );
}
