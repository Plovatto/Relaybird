'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { readPlanLimit } from '@/lib/api/plan-limit';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { useFormatBytes } from './use-format-bytes';

export function useUploadErrorMessage() {
  const t = useTranslations('Knowledge.upload');
  const format = useFormatter();
  const formatBytes = useFormatBytes();
  const getMessage = useApiErrorMessage();

  return (error: unknown): string => {
    const planLimit = readPlanLimit(error);
    const resource = planLimit?.resource;
    if (planLimit === undefined || resource === undefined) {
      return getMessage(error);
    }
    const display = (value: number) =>
      resource === 'storageBytes' ? formatBytes(value) : format.number(value);
    return t('planLimit', {
      resource: t(`resources.${resource}`),
      used: display(planLimit.used),
      limit: display(planLimit.limit),
    });
  };
}
