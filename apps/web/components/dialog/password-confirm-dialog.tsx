'use client';

import { useTranslations } from 'next-intl';
import { type ComponentProps, useState } from 'react';
import { PasswordField } from '@/components/forms/password-field';
import { ConfirmDialog } from './confirm-dialog';

type PasswordConfirmDialogProps = Omit<ComponentProps<typeof ConfirmDialog>, 'onConfirm'> &
  Readonly<{ onConfirm: (password: string) => Promise<unknown> }>;

export function PasswordConfirmDialog({
  onConfirm,
  confirmDisabled = false,
  children,
  ...dialogProps
}: PasswordConfirmDialogProps) {
  const t = useTranslations('PasswordConfirmDialog');
  const [password, setPassword] = useState('');

  return (
    <ConfirmDialog
      {...dialogProps}
      confirmDisabled={confirmDisabled || password === ''}
      onConfirm={() => onConfirm(password)}
    >
      {children}
      <PasswordField
        label={t('password')}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
    </ConfirmDialog>
  );
}
