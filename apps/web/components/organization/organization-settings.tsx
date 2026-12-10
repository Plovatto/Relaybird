'use client';

import { useTranslations } from 'next-intl';
import { AuditLog } from '@/components/audit/audit-log';
import { RequirePermission } from '@/components/session/require-permission';
import { useCan, useCurrentOrg } from '@/components/session/session-context';
import { SettingsPage } from '@/components/settings/settings-page';
import { QueryFallback } from '@/components/states/query-fallback';
import { useOrganization } from '@/lib/api/organizations';
import { DangerZone } from './danger-zone';
import { OrganizationForm } from './organization-form';

function OrganizationDetails({ orgId }: Readonly<{ orgId: string }>) {
  const canWrite = useCan('org:write');
  const { data, error, refetch } = useOrganization(orgId);

  if (data) {
    return <OrganizationForm key={data.id} organization={data} canWrite={canWrite} />;
  }
  return <QueryFallback error={error} refetch={refetch} />;
}

export function OrganizationSettings() {
  const t = useTranslations('OrganizationSettings');
  const currentOrg = useCurrentOrg();

  return (
    <RequirePermission permission="org:read">
      <SettingsPage title={t('title')} description={t('description')}>
        {currentOrg ? <OrganizationDetails orgId={currentOrg.organization.id} /> : null}
        <AuditLog />
        <DangerZone />
      </SettingsPage>
    </RequirePermission>
  );
}
