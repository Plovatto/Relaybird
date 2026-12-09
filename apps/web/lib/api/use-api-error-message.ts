'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { ApiError } from './api-error';
import { isKnownErrorCode, NETWORK_ERROR_CODE, UNKNOWN_ERROR_CODE } from './error-codes';
import { readPlanLimit } from './plan-limit';

const SECONDS_PER_MINUTE = 60;
const RETRY_CODES = ['ACCOUNT_LOCKED', 'RATE_LIMITED'] as const;

function getRetryCode(error: ApiError): (typeof RETRY_CODES)[number] | undefined {
  const seconds = error.details.retryAfterSeconds;
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) {
    return undefined;
  }
  return RETRY_CODES.find((code) => code === error.code);
}

const PLAN_LIMIT_MESSAGE_KEYS = ['documents', 'faqEntries'] as const;

type PlanLimitKey = 'PLAN_LIMIT_REACHED' | (typeof PLAN_LIMIT_MESSAGE_KEYS)[number];

function getPlanLimit(
  error: ApiError,
): { key: PlanLimitKey; used: number; limit: number } | undefined {
  const planLimit = readPlanLimit(error);
  if (planLimit === undefined) {
    return undefined;
  }
  const { resource, used, limit } = planLimit;
  if (resource === undefined) {
    return { key: 'PLAN_LIMIT_REACHED', used, limit };
  }
  const key = PLAN_LIMIT_MESSAGE_KEYS.find((known) => known === resource);
  return key ? { key, used, limit } : undefined;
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
          return planLimit(limits.key, { used: limits.used, limit: limits.limit });
        }
      }
      const code = error instanceof ApiError ? error.code : UNKNOWN_ERROR_CODE;
      const known = isKnownErrorCode(code) || code === NETWORK_ERROR_CODE;
      return t(known ? code : UNKNOWN_ERROR_CODE);
    },
    [t, retry, planLimit],
  );
}
