'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { EmptyState } from '@/components/states/empty-state';
import { type PermissionKey, useCan } from './session-context';

type RequirePermissionProps = Readonly<{
  permission: PermissionKey;
  children: ReactNode;
}>;

export function RequirePermission({ permission, children }: RequirePermissionProps) {
  const t = useTranslations('NoAccess');
  const allowed = useCan(permission);

  if (!allowed) {
    return <EmptyState title={t('title')} description={t('description')} />;
  }

  return children;
}
