'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { useCan, useCurrentOrg } from '@/components/session/session-context';
import { SettingsCard } from '@/components/settings/settings-card';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { type AuditFilters as AuditQueryFilters, useAuditLog } from '@/lib/api/audit';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { cn } from '@/lib/cn';
import { dayEndIso, dayStartIso } from './audit-dates';
import { AuditFilters, type AuditFilterValues } from './audit-filters';
import { AuditTable } from './audit-table';

const EMPTY_FILTERS: AuditFilterValues = { type: '', from: '', to: '' };

function AuditEntries({
  orgId,
  timeZone,
  filters,
}: Readonly<{ orgId: string; timeZone: string; filters: AuditQueryFilters }>) {
  const t = useTranslations('AuditLog');
  const getMessage = useApiErrorMessage();
  const {
    data,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useAuditLog(orgId, filters);

  const events = useMemo(() => data?.pages.flatMap((page) => page.items) ?? [], [data]);

  if (!data) {
    return error ? (
      <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />
    ) : (
      <Skeleton />
    );
  }
  if (events.length === 0) {
    return <EmptyState title={t('empty.title')} description={t('empty.description')} />;
  }
  return (
    <div className="flex flex-col gap-4">
      <AuditTable events={events} timeZone={timeZone} />
      {isFetchNextPageError && error ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {getMessage(error)}
        </p>
      ) : null}
      {hasNextPage ? (
        <button
          type="button"
          onClick={() => void fetchNextPage()}
          disabled={isFetchingNextPage}
          aria-busy={isFetchingNextPage}
          className={cn(
            secondaryButtonClassName,
            'w-full self-start disabled:opacity-60 sm:w-auto',
          )}
        >
          {isFetchingNextPage ? t('loadingMore') : t('loadMore')}
        </button>
      ) : null}
    </div>
  );
}

export function AuditLog() {
  const t = useTranslations('AuditLog');
  const canRead = useCan('audit:read');
  const currentOrg = useCurrentOrg();
  const [values, setValues] = useState<AuditFilterValues>(EMPTY_FILTERS);

  if (!canRead || !currentOrg) {
    return null;
  }
  const { id, timezone } = currentOrg.organization;
  const filters: AuditQueryFilters = {
    type: values.type || undefined,
    from: dayStartIso(values.from, timezone),
    to: dayEndIso(values.to, timezone),
  };

  return (
    <SettingsCard title={t('title')}>
      <AuditFilters values={values} onChange={setValues} />
      <AuditEntries orgId={id} timeZone={timezone} filters={filters} />
    </SettingsCard>
  );
}
