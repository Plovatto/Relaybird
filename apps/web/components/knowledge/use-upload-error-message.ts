'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { ApiError } from '@/lib/api/api-error';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { useFormatBytes } from './use-format-bytes';

const PLAN_RESOURCES = ['documents', 'storageBytes', 'chunks', 'faqEntries'] as const;

type PlanResource = (typeof PLAN_RESOURCES)[number];

type PlanLimit = Readonly<{ resource: PlanResource; used: number; limit: number }>;

function getPlanLimit(error: unknown): PlanLimit | undefined {
  if (!(error instanceof ApiError) || error.code !== 'PLAN_LIMIT_REACHED') {
    return undefined;
  }
  const { resource, used, limit } = error.details;
  const known = PLAN_RESOURCES.find((candidate) => candidate === resource);
  if (known === undefined || typeof used !== 'number' || typeof limit !== 'number') {
    return undefined;
  }
  return { resource: known, used, limit };
}

export function useUploadErrorMessage() {
  const t = useTranslations('Knowledge.upload');
  const format = useFormatter();
  const formatBytes = useFormatBytes();
  const getMessage = useApiErrorMessage();

  return (error: unknown): string => {
    const planLimit = getPlanLimit(error);
    if (planLimit === undefined) {
      return getMessage(error);
    }
    const display = (value: number) =>
      planLimit.resource === 'storageBytes' ? formatBytes(value) : format.number(value);
    return t('planLimit', {
      resource: t(`resources.${planLimit.resource}`),
      used: display(planLimit.used),
      limit: display(planLimit.limit),
    });
  };
}
