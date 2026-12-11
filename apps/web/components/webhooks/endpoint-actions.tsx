'use client';

import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { ConfirmDialog } from '@/components/dialog/confirm-dialog';
import {
  dangerOutlineButtonClassName,
  secondaryButtonClassName,
} from '@/components/forms/button-styles';
import { FormError } from '@/components/forms/form-error';
import { ToggleSwitch } from '@/components/forms/toggle-switch';
import {
  useDeleteWebhook,
  useRotateWebhookSecret,
  useUpdateWebhook,
  type WebhookEndpoint,
} from '@/lib/api/webhooks';
import { EndpointFormDialog } from './endpoint-form-dialog';
import { SecretRevealDialog } from './secret-reveal-dialog';

type EndpointActionsProps = Readonly<{
  orgId: string;
  endpoint: WebhookEndpoint;
}>;

type OpenDialog =
  | Readonly<{ kind: 'edit' | 'delete'; secret?: undefined }>
  | Readonly<{ kind: 'rotate' | 'reveal'; secret?: string | undefined }>
  | undefined;

export function EndpointActions({ orgId, endpoint }: EndpointActionsProps) {
  const t = useTranslations('Webhooks.actions');
  const tSecret = useTranslations('Webhooks.secret');
  const switchLabelId = useId();
  const [dialog, setDialog] = useState<OpenDialog>(undefined);
  const update = useUpdateWebhook(orgId);
  const rotate = useRotateWebhookSecret(orgId);
  const remove = useDeleteWebhook(orgId);
  const close = () => setDialog(undefined);

  const confirmRotate = async () => {
    const { secret } = await rotate.mutateAsync(endpoint.id);
    setDialog({ kind: 'rotate', secret });
  };

  const closeRotate = () => {
    setDialog((current) =>
      current?.secret ? { kind: 'reveal', secret: current.secret } : undefined,
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <div className="flex items-center gap-2">
          <ToggleSwitch
            checked={endpoint.isActive}
            disabled={update.isPending}
            labelledBy={switchLabelId}
            onToggle={() =>
              update.mutate({ id: endpoint.id, body: { isActive: !endpoint.isActive } })
            }
          />
          <span id={switchLabelId} className="text-sm font-medium">
            {t('enabled')}
          </span>
        </div>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <button
            type="button"
            onClick={() => setDialog({ kind: 'edit' })}
            className={secondaryButtonClassName}
          >
            {t('edit')}
          </button>
          <button
            type="button"
            onClick={() => setDialog({ kind: 'rotate' })}
            className={secondaryButtonClassName}
          >
            {t('rotate')}
          </button>
          <button
            type="button"
            onClick={() => setDialog({ kind: 'delete' })}
            className={dangerOutlineButtonClassName}
          >
            {t('delete')}
          </button>
        </div>
      </div>
      <FormError error={update.error} />
      {dialog?.kind === 'edit' ? (
        <EndpointFormDialog orgId={orgId} endpoint={endpoint} onClose={close} />
      ) : null}
      {dialog?.kind === 'rotate' ? (
        <ConfirmDialog
          title={t('rotateTitle')}
          description={t('rotateDescription')}
          confirmLabel={t('rotateConfirm')}
          destructive
          onConfirm={confirmRotate}
          onClose={closeRotate}
        />
      ) : null}
      {dialog?.kind === 'reveal' && dialog.secret ? (
        <SecretRevealDialog
          title={tSecret('rotatedTitle')}
          secret={dialog.secret}
          onClose={close}
        />
      ) : null}
      {dialog?.kind === 'delete' ? (
        <ConfirmDialog
          title={t('deleteTitle')}
          description={t('deleteDescription', { url: endpoint.url })}
          confirmLabel={t('deleteConfirm')}
          destructive
          onConfirm={() => remove.mutateAsync(endpoint.id)}
          onClose={close}
        />
      ) : null}
    </div>
  );
}
