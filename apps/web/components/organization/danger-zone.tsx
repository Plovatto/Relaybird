'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useCan, useCurrentOrg } from '@/components/session/session-context';
import { DeleteOrganizationDialog } from './delete-organization-dialog';
import { TransferOwnershipDialog } from './transfer-ownership-dialog';

type Action = 'transfer' | 'delete';

const actionButtonClassName =
  'inline-flex min-h-11 shrink-0 items-center justify-center rounded-md border border-red-700 px-4 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2 focus-visible:outline-none dark:border-red-300 dark:text-red-300 dark:hover:bg-red-950';

type DangerActionProps = Readonly<{
  title: string;
  summary: string;
  onOpen: () => void;
}>;

function DangerAction({ title, summary, onOpen }: DangerActionProps) {
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-muted-foreground text-sm">{summary}</p>
      </div>
      <button type="button" onClick={onOpen} className={actionButtonClassName}>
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
    <section
      aria-labelledby="danger-zone-title"
      className="flex flex-col rounded-xl border border-red-700 p-4 dark:border-red-300"
    >
      <h2 id="danger-zone-title" className="text-lg font-semibold text-red-700 dark:text-red-300">
        {t('title')}
      </h2>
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
    </section>
  );
}
