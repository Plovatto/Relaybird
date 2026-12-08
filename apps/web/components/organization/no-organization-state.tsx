'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EmptyState } from '@/components/states/empty-state';
import { CreateOrganizationDialog } from './create-organization-dialog';

export function NoOrganizationState() {
  const t = useTranslations('NoOrganization');
  const [creating, setCreating] = useState(false);

  return (
    <>
      <EmptyState
        title={t('title')}
        description={t('description')}
        action={
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="bg-primary text-primary-foreground focus-visible:ring-ring inline-flex min-h-11 items-center justify-center rounded-md px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            {t('create')}
          </button>
        }
      />
      {creating ? <CreateOrganizationDialog onClose={() => setCreating(false)} /> : null}
    </>
  );
}
