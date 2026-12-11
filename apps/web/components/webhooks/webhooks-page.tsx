'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { primaryButtonClassName } from '@/components/forms/button-styles';
import { RequirePermission } from '@/components/session/require-permission';
import { type Membership, useCurrentOrg } from '@/components/session/session-context';
import { settingsListClassName } from '@/components/settings/button-styles';
import { SettingsPage } from '@/components/settings/settings-page';
import { EmptyState } from '@/components/states/empty-state';
import { QueryFallback } from '@/components/states/query-fallback';
import { Link } from '@/i18n/navigation';
import { type CreatedWebhook, useWebhooks } from '@/lib/api/webhooks';
import { cn } from '@/lib/cn';
import { WEBHOOK_LIMITS } from '@/lib/webhooks/webhook-events';
import { EndpointCard } from './endpoint-card';
import { EndpointFormDialog } from './endpoint-form-dialog';
import { SecretRevealDialog } from './secret-reveal-dialog';

type CreateActionProps = Readonly<{
  plan: Membership['organization']['plan'];
  atLimit: boolean;
  onCreate: () => void;
}>;

function CreateAction({ plan, atLimit, onCreate }: CreateActionProps) {
  const t = useTranslations('Webhooks');

  if (!atLimit) {
    return (
      <button type="button" onClick={onCreate} className={primaryButtonClassName}>
        {t('create')}
      </button>
    );
  }
  if (plan === 'free') {
    return (
      <Link href="/app/settings/billing" className={primaryButtonClassName}>
        {t('upgrade')}
      </Link>
    );
  }
  return <span className="text-muted-foreground text-sm">{t('limitReached')}</span>;
}

function WebhooksScreen({ membership }: Readonly<{ membership: Membership }>) {
  const t = useTranslations('Webhooks');
  const { organization } = membership;
  const { data, error, refetch } = useWebhooks(organization.id);
  const [creating, setCreating] = useState(false);
  const [revealed, setRevealed] = useState<CreatedWebhook | undefined>(undefined);
  const limit = WEBHOOK_LIMITS.endpointsByPlan[organization.plan];

  const renderBody = () => {
    if (!data) {
      return <QueryFallback error={error} refetch={refetch} />;
    }
    return (
      <div className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">
          {t('usage', { used: data.items.length, limit })}
        </p>
        {data.items.length === 0 ? (
          <EmptyState title={t('emptyTitle')} description={t('emptyDescription')} />
        ) : (
          <ul
            aria-label={t('listLabel')}
            className={cn(settingsListClassName, 'bg-card rounded-xl')}
          >
            {data.items.map((endpoint) => (
              <EndpointCard
                key={endpoint.id}
                orgId={organization.id}
                endpoint={endpoint}
                timezone={organization.timezone}
              />
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <>
      <SettingsPage
        title={t('title')}
        description={t('description')}
        width="wide"
        action={
          data ? (
            <CreateAction
              plan={organization.plan}
              atLimit={data.items.length >= limit}
              onCreate={() => setCreating(true)}
            />
          ) : null
        }
      >
        {renderBody()}
      </SettingsPage>
      {creating ? (
        <EndpointFormDialog
          orgId={organization.id}
          onCreated={(created) => {
            setCreating(false);
            setRevealed(created);
          }}
          onClose={() => setCreating(false)}
        />
      ) : null}
      {revealed ? (
        <SecretRevealDialog
          title={t('secret.createdTitle')}
          secret={revealed.secret}
          onClose={() => setRevealed(undefined)}
        />
      ) : null}
    </>
  );
}

export function WebhooksPage() {
  const currentOrg = useCurrentOrg();

  return (
    <RequirePermission permission="webhooks:write">
      {currentOrg ? <WebhooksScreen membership={currentOrg} /> : null}
    </RequirePermission>
  );
}
