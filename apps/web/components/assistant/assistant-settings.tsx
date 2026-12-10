'use client';

import { useTranslations } from 'next-intl';
import { RequirePermission } from '@/components/session/require-permission';
import { useCan, useCurrentOrg } from '@/components/session/session-context';
import { SettingsPage } from '@/components/settings/settings-page';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { useAssistantSettings } from '@/lib/api/assistant';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { AssistantForm } from './assistant-form';

function AssistantDetails({ orgId }: Readonly<{ orgId: string }>) {
  const getMessage = useApiErrorMessage();
  const canWrite = useCan('assistant:write');
  const { data, error, refetch } = useAssistantSettings(orgId);

  if (data) {
    return <AssistantForm key={orgId} orgId={orgId} settings={data} canWrite={canWrite} />;
  }
  if (error) {
    return <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />;
  }
  return <Skeleton />;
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
