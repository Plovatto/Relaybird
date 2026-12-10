'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { type FieldPath, type FieldValues, type UseFormProps, useForm } from 'react-hook-form';
import type { z } from 'zod';
import { ApiError } from '@/lib/api/api-error';
import '@/lib/zod/jitless';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getFieldErrors(error: unknown): Array<[string, string]> {
  if (!(error instanceof ApiError) || error.code !== 'VALIDATION_FAILED') {
    return [];
  }
  const fields = error.details.fields;
  if (!isRecord(fields)) {
    return [];
  }
  return Object.entries(fields).flatMap(([name, messages]) => {
    const message = Array.isArray(messages) ? messages[0] : messages;
    return typeof message === 'string' ? [[name, message] as [string, string]] : [];
  });
}

export function useApiForm<TInput extends FieldValues, TOutput extends FieldValues>(
  schema: z.ZodType<TOutput, TInput>,
  options: Omit<UseFormProps<TInput, unknown, TOutput>, 'resolver'> = {},
) {
  const form = useForm<TInput, unknown, TOutput>({ ...options, resolver: zodResolver(schema) });
  const [submitError, setSubmitError] = useState<unknown>(null);

  const submit = (onValid: (values: TOutput) => Promise<unknown>) =>
    form.handleSubmit(async (values) => {
      setSubmitError(null);
      try {
        await onValid(values);
      } catch (error) {
        const fieldErrors = getFieldErrors(error);
        if (fieldErrors.length === 0) {
          setSubmitError(error);
          return;
        }
        fieldErrors.forEach(([name, message], index) => {
          form.setError(
            name as FieldPath<TInput>,
            { type: 'server', message },
            { shouldFocus: index === 0 },
          );
        });
      }
    });

  return { form, submit, submitError };
}
