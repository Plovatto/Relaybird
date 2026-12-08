'use client';

import { useTranslations } from 'next-intl';
import { AuditLog } from '@/components/audit/audit-log';
import { RequirePermission } from '@/components/session/require-permission';
import { useCan, useCurrentOrg } from '@/components/session/session-context';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { useOrganization } from '@/lib/api/organizations';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { DangerZone } from './danger-zone';
import { OrganizationForm } from './organization-form';

function OrganizationDetails({ orgId }: Readonly<{ orgId: string }>) {
  const getMessage = useApiErrorMessage();
  const canWrite = useCan('org:write');
  const { data, error, refetch } = useOrganization(orgId);

  if (data) {
    return <OrganizationForm key={data.id} organization={data} canWrite={canWrite} />;
  }
  if (error) {
    return <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />;
  }
  return <Skeleton />;
}

export function OrganizationSettings() {
  const t = useTranslations('OrganizationSettings');
  const currentOrg = useCurrentOrg();

  return (
    <RequirePermission permission="org:read">
      <section aria-labelledby="organization-settings-title" className="flex flex-col gap-4">
        <h1 id="organization-settings-title" className="text-xl font-semibold">
          {t('title')}
        </h1>
        {currentOrg ? <OrganizationDetails orgId={currentOrg.organization.id} /> : null}
        <AuditLog />
        <DangerZone />

      </section>
    </RequirePermission>
  );
}
