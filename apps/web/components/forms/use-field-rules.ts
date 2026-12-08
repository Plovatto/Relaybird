'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { z } from 'zod';

export function useFieldRules() {
  const t = useTranslations('Forms.validation');

  return useMemo(() => {
    const text = (min: number, max: number) =>
      z
        .string()
        .trim()
        .min(1, t('required'))
        .min(min, t('minLength', { min }))
        .max(max, t('maxLength', { max }));

    return {
      text,
      email: (max: number) =>
        z
          .string()
          .trim()
          .min(1, t('required'))
          .max(max, t('maxLength', { max }))
          .pipe(z.email(t('email'))),
      password: (min: number, max: number) =>
        z
          .string()
          .min(1, t('required'))
          .min(min, t('minLength', { min }))
          .max(max, t('maxLength', { max })),
    };
  }, [t]);
}
