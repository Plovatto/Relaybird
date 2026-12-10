import type { ReactNode } from 'react';
import { LuCheck } from 'react-icons/lu';
import { FormError } from '@/components/forms/form-error';
import { SubmitButton } from '@/components/forms/submit-button';

function SavedMessage({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <p
      role="status"
      className="flex items-center gap-2 text-sm text-green-800 dark:text-green-300"
    >
      <LuCheck aria-hidden="true" className="size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

type FormFooterProps = Readonly<{
  error: unknown;
  pending: boolean;
  submitLabel: string;
  savedLabel?: string | undefined;
  saved?: boolean;
  canSubmit?: boolean;
}>;

export function FormFooter({
  error,
  pending,
  submitLabel,
  savedLabel,
  saved = false,
  canSubmit = true,
}: FormFooterProps) {
  return (
    <>
      <FormError error={error} />
      {canSubmit ? (
        <div className="border-border flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center">
          <SubmitButton pending={pending} className="sm:w-auto">
            {submitLabel}
          </SubmitButton>
          {saved && savedLabel ? <SavedMessage>{savedLabel}</SavedMessage> : null}
        </div>
      ) : null}
    </>
  );
}
