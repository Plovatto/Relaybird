'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { Controller } from 'react-hook-form';
import { z } from 'zod';
import { FormDialog } from '@/components/dialog/form-dialog';
import { FormError } from '@/components/forms/form-error';
import { TextField } from '@/components/forms/text-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { useFieldRules } from '@/components/forms/use-field-rules';
import {
  type CreatedWebhook,
  readUrlBlockedReason,
  useCreateWebhook,
  useUpdateWebhook,
  type WebhookEndpoint,
  type WebhookEventType,
} from '@/lib/api/webhooks';
import { WEBHOOK_EVENT_TYPES, WEBHOOK_LIMITS } from '@/lib/webhooks/webhook-events';
import { buildWebhookUpdate } from '@/lib/webhooks/webhook-update';
import { EventsField } from './events-field';

type EndpointFormDialogProps = Readonly<{
  orgId: string;
  endpoint?: WebhookEndpoint;
  onCreated?: (created: CreatedWebhook) => void;
  onClose: () => void;
}>;

export function EndpointFormDialog({
  orgId,
  endpoint,
  onCreated,
  onClose,
}: EndpointFormDialogProps) {
  const t = useTranslations('Webhooks.form');
  const tBlocked = useTranslations('Webhooks.urlBlocked');
  const rules = useFieldRules();
  const createWebhook = useCreateWebhook(orgId);
  const updateWebhook = useUpdateWebhook(orgId);

  const schema = useMemo(
    () =>
      z.object({
        url: rules.url(WEBHOOK_LIMITS.urlMaxLength),
        description: rules.optionalText(WEBHOOK_LIMITS.descriptionMaxLength),
        events: z.array(z.enum(WEBHOOK_EVENT_TYPES)).min(1, t('eventsRequired')),
      }),
    [rules, t],
  );

  const { form, submit, submitError } = useApiForm(schema, {
    defaultValues: {
      url: endpoint?.url ?? '',
      description: endpoint?.description ?? '',
      events: endpoint ? [...endpoint.events] : ([] as WebhookEventType[]),
    },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = submit(async ({ url, description, events }) => {
    try {
      if (endpoint) {
        const body = buildWebhookUpdate(endpoint, { url, description, events });
        if (Object.keys(body).length > 0) {
          await updateWebhook.mutateAsync({ id: endpoint.id, body });
        }
        onClose();
        return;
      }
      const created = await createWebhook.mutateAsync({
        url,
        events,
        ...(description ? { description } : {}),
      });
      onCreated?.(created);
    } catch (error) {
      const reason = readUrlBlockedReason(error);
      if (reason === undefined) {
        throw error;
      }
      form.setError('url', { type: 'server', message: tBlocked(reason) }, { shouldFocus: true });
    }
  });

  return (
    <FormDialog
      title={endpoint ? t('editTitle') : t('createTitle')}
      onClose={onClose}
      onSubmit={onSubmit}
      error={<FormError error={submitError} />}
      pending={isSubmitting}
      cancelLabel={t('cancel')}
      submitLabel={endpoint ? t('save') : t('create')}
    >
      <TextField
        label={t('url')}
        hint={t('urlHint')}
        type="url"
        inputMode="url"
        autoComplete="off"
        spellCheck={false}
        placeholder="https://example.com/webhooks"
        {...form.register('url')}
        error={errors.url?.message}
      />
      <TextField
        label={t('description')}
        autoComplete="off"
        {...form.register('description')}
        error={errors.description?.message}
      />
      <Controller
        control={form.control}
        name="events"
        render={({ field }) => (
          <EventsField
            value={field.value}
            onChange={field.onChange}
            error={errors.events?.message}
          />
        )}
      />
    </FormDialog>
  );
}
