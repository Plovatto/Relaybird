'use client';

import { LuCircleAlert } from 'react-icons/lu';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { cn } from '@/lib/cn';

export const formErrorClassName =
  'border-border bg-muted flex items-start gap-2 rounded-md border p-3 text-sm text-red-700 dark:text-red-300';

type FormErrorProps = Readonly<{
  error: unknown;
  className?: string;
}>;

export function FormError({ error, className }: FormErrorProps) {
  const getMessage = useApiErrorMessage();

  if (!error) {
    return null;
  }

  return (
    <div role="alert" className={cn(formErrorClassName, className)}>
      <LuCircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <p>{getMessage(error)}</p>
    </div>
  );
}
