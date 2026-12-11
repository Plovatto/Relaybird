'use client';

import { LuCircleAlert } from 'react-icons/lu';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { cn } from '@/lib/cn';

export const formErrorClassName =
  'flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200';

type FormErrorProps = Readonly<{
  error: unknown;
  className?: string;
  message?: string | undefined;
}>;

export function FormError({ error, className, message }: FormErrorProps) {
  const getMessage = useApiErrorMessage();

  if (!error) {
    return null;
  }

  return (
    <div role="alert" className={cn(formErrorClassName, className)}>
      <LuCircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <p>{message ?? getMessage(error)}</p>
    </div>
  );
}
