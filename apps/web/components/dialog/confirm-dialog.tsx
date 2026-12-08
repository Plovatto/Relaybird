'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { FormError } from '@/components/forms/form-error';
import { SubmitButton } from '@/components/forms/submit-button';
import { cn } from '@/lib/cn';
import { Dialog } from './dialog';

type ConfirmDialogProps = Readonly<{
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  confirmDisabled?: boolean;
  children?: ReactNode;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
}>;

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  destructive = false,
  confirmDisabled = false,
  children,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const t = useTranslations('ConfirmDialog');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(undefined);

  const confirm = async () => {
    setPending(true);
    setError(undefined);
    try {
      await onConfirm();
      onClose();
    } catch (caught) {
      setError(caught);
      setPending(false);
    }
  };

  return (
    <Dialog title={title} onClose={pending ? () => undefined : onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">{description}</p>
        {children}
        <FormError error={error} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            data-autofocus
            disabled={pending}
            onClick={onClose}
            className="border-border hover:bg-muted focus-visible:ring-ring inline-flex min-h-11 items-center justify-center rounded-md border px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
          >
            {t('cancel')}
          </button>
          <SubmitButton
            pending={pending}
            disabled={confirmDisabled}
            onClick={() => void confirm()}
            className={cn(
              'sm:w-auto',
              destructive && 'bg-red-700 text-white hover:bg-red-800 dark:bg-red-600',
            )}
          >
            {confirmLabel}
          </SubmitButton>
        </div>
      </div>
    </Dialog>
  );
}
