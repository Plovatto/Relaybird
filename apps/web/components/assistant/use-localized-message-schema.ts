'use client';

import { useMemo } from 'react';
import { z } from 'zod';
import { useFieldRules } from '@/components/forms/use-field-rules';

export const MESSAGE_MAX_LENGTH = 300;

export function useLocalizedMessageSchema() {
  const rules = useFieldRules();

  return useMemo(() => {
    const message = rules.text(1, MESSAGE_MAX_LENGTH);
    return z.object({ pt: message, en: message });
  }, [rules]);
}
