'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useCan, useCurrentOrg } from '@/components/session/session-context';
import { dangerOutlineButtonClassName } from '@/components/settings/button-styles';
import { SettingsCard } from '@/components/settings/settings-card';
import { DeleteOrganizationDialog } from './delete-organization-dialog';
import { TransferOwnershipDialog } from './transfer-ownership-dialog';

type Action = 'transfer' | 'delete';

type DangerActionProps = Readonly<{
  title: string;
  summary: string;
  onOpen: () => void;
}>;

function DangerAction({ title, summary, onOpen }: DangerActionProps) {
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-muted-foreground text-sm">{summary}</p>
      </div>
      <button type="button" onClick={onOpen} className={dangerOutlineButtonClassName}>
        {title}
      </button>
    </li>
  );
}

export function DangerZone() {
  const t = useTranslations('DangerZone');
  const currentOrg = useCurrentOrg();
  const canTransfer = useCan('org:transfer');
  const canDelete = useCan('org:delete');
  const [action, setAction] = useState<Action | undefined>(undefined);

  if (!currentOrg || (!canTransfer && !canDelete)) {
    return null;
  }

  const close = () => setAction(undefined);

  return (
    <SettingsCard title={t('title')} tone="danger">
      <ul className="divide-border flex flex-col divide-y">
        {canTransfer ? (
          <DangerAction
            title={t('transferTitle')}
            summary={t('transferSummary')}
            onOpen={() => setAction('transfer')}
          />
        ) : null}
        {canDelete ? (
          <DangerAction
            title={t('deleteTitle')}
            summary={t('deleteSummary')}
            onOpen={() => setAction('delete')}
          />
        ) : null}
      </ul>
      {action === 'transfer' ? (
        <TransferOwnershipDialog organization={currentOrg.organization} onClose={close} />
      ) : null}
      {action === 'delete' ? (
        <DeleteOrganizationDialog organization={currentOrg.organization} onClose={close} />
      ) : null}
    </SettingsCard>
  );
}
