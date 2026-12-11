'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { Pill, type PillTone } from '@/components/states/pill';
import type { WebhookEndpoint } from '@/lib/api/webhooks';
import { WEBHOOK_EVENT_LABEL_KEYS } from '@/lib/webhooks/webhook-events';
import { EndpointActions } from './endpoint-actions';

type EndpointCardProps = Readonly<{
  orgId: string;
  endpoint: WebhookEndpoint;
  timezone: string;
}>;

const DELIVERY_TONES: Record<NonNullable<WebhookEndpoint['lastDelivery']>['status'], PillTone> = {
  pending: 'info',
  succeeded: 'success',
  failed: 'danger',
  canceled: 'neutral',
};

export function EndpointCard({ orgId, endpoint, timezone }: EndpointCardProps) {
  const t = useTranslations('Webhooks.card');
  const tEvents = useTranslations('Webhooks.events');
  const tStatus = useTranslations('Webhooks.deliveryStatus');
  const format = useFormatter();
  const { lastDelivery } = endpoint;

  return (
    <li className="flex min-w-0 flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span title={endpoint.url} className="min-w-0 flex-1 text-sm font-medium break-all">
          {endpoint.url}
        </span>
        <Pill tone={endpoint.isActive ? 'success' : 'neutral'}>
          {endpoint.isActive ? t('active') : t('disabled')}
        </Pill>
      </div>
      {endpoint.description ? (
        <p className="text-muted-foreground text-sm break-words">{endpoint.description}</p>
      ) : null}
      {endpoint.failingSince ? (
        <p
          role="status"
          className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {t(endpoint.disabledReason === 'failing' ? 'disabledFailing' : 'failing', {
            date: format.dateTime(new Date(endpoint.failingSince), {
              dateStyle: 'medium',
              timeStyle: 'short',
              timeZone: timezone,
            }),
          })}
        </p>
      ) : null}
      <ul aria-label={t('events')} className="flex flex-wrap gap-1.5">
        {endpoint.events.map((type) => (
          <li key={type}>
            <Pill tone="neutral">{tEvents(WEBHOOK_EVENT_LABEL_KEYS[type])}</Pill>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
        {lastDelivery ? (
          <>
            {t('lastDelivery')}
            <Pill tone={DELIVERY_TONES[lastDelivery.status]}>{tStatus(lastDelivery.status)}</Pill>
            {format.dateTime(new Date(lastDelivery.at), {
              dateStyle: 'medium',
              timeStyle: 'short',
              timeZone: timezone,
            })}
          </>
        ) : (
          t('noDeliveries')
        )}
      </p>
      <EndpointActions orgId={orgId} endpoint={endpoint} />
    </li>
  );
}
