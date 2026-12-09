'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { z } from 'zod';

const WEB_PROTOCOLS: readonly string[] = ['http:', 'https:'];

function isWebUrl(value: string): boolean {
  return URL.canParse(value) && WEB_PROTOCOLS.includes(new URL(value).protocol);
}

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
      optionalText: (max: number) => z.string().trim().max(max, t('maxLength', { max })),
      email: (max: number) =>
        z
          .string()
          .trim()
          .min(1, t('required'))
          .max(max, t('maxLength', { max }))
          .pipe(z.email(t('email'))),
      url: (max: number) =>
        z
          .string()
          .trim()
          .min(1, t('required'))
          .max(max, t('maxLength', { max }))
          .refine(isWebUrl, t('url')),
      password: (min: number, max: number) =>
        z
          .string()
          .min(1, t('required'))
          .min(min, t('minLength', { min }))
          .max(max, t('maxLength', { max })),
    };
  }, [t]);
}
