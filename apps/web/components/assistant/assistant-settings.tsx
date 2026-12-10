'use client';

import { useTranslations } from 'next-intl';
import { RequirePermission } from '@/components/session/require-permission';
import { useCan, useCurrentOrg } from '@/components/session/session-context';
import { SettingsPage } from '@/components/settings/settings-page';
import { QueryFallback } from '@/components/states/query-fallback';
import { useAssistantSettings } from '@/lib/api/assistant';
import { AssistantForm } from './assistant-form';

function AssistantDetails({ orgId }: Readonly<{ orgId: string }>) {
  const canWrite = useCan('assistant:write');
  const { data, error, refetch } = useAssistantSettings(orgId);

  if (data) {
    return <AssistantForm key={orgId} orgId={orgId} settings={data} canWrite={canWrite} />;
  }
  return <QueryFallback error={error} refetch={refetch} />;
}

export function AssistantSettings() {
  const t = useTranslations('AssistantSettings');
  const currentOrg = useCurrentOrg();

  return (
    <RequirePermission permission="assistant:read">
      <SettingsPage title={t('title')} description={t('description')}>
        {currentOrg ? <AssistantDetails orgId={currentOrg.organization.id} /> : null}
      </SettingsPage>
    </RequirePermission>
  );
}
