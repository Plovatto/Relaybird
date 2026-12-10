'use client';

import type { ComponentProps, ReactNode } from 'react';
import { CancelSubmitActions } from '@/components/forms/cancel-submit-actions';
import { Dialog } from './dialog';

type FormDialogProps = Readonly<{
  title: string;
  onClose: () => void;
  onSubmit: ComponentProps<'form'>['onSubmit'];
  error: ReactNode;
  pending: boolean;
  cancelLabel: string;
  submitLabel: string;
  children: ReactNode;
}>;

export function FormDialog({
  title,
  onClose,
  onSubmit,
  error,
  pending,
  cancelLabel,
  submitLabel,
  children,
}: FormDialogProps) {
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {children}
        {error}
        <CancelSubmitActions
          cancelLabel={cancelLabel}
          submitLabel={submitLabel}
          pending={pending}
          onCancel={onClose}
        />
      </form>
    </Dialog>
  );
}
