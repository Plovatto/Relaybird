'use client';

import { useTranslations } from 'next-intl';
import { RequirePermission } from '@/components/session/require-permission';
import { useCan, useCurrentOrg } from '@/components/session/session-context';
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
      <section aria-labelledby="assistant-settings-title" className="flex flex-col gap-4">
        <h1 id="assistant-settings-title" className="text-xl font-semibold">
          {t('title')}
        </h1>
        {currentOrg ? <AssistantDetails orgId={currentOrg.organization.id} /> : null}
      </section>
    </RequirePermission>
  );
}
