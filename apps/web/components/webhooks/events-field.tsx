'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { CheckboxField } from '@/components/settings/checkbox-field';
import {
  WEBHOOK_EVENT_GROUPS,
  WEBHOOK_EVENT_LABEL_KEYS,
  WEBHOOK_EVENT_TYPES,
} from '@/lib/webhooks/webhook-events';
import type { WebhookEventType } from '@/lib/api/webhooks';

type EventsFieldProps = Readonly<{
  value: readonly WebhookEventType[];
  onChange: (next: WebhookEventType[]) => void;
  error?: string | undefined;
}>;

function toggle(
  current: readonly WebhookEventType[],
  targets: readonly WebhookEventType[],
  checked: boolean,
): WebhookEventType[] {
  const rest = current.filter((event) => !targets.includes(event));
  return checked
    ? WEBHOOK_EVENT_TYPES.filter((event) => [...rest, ...targets].includes(event))
    : rest;
}

function ToggleAll({
  label,
  checked,
  onChange,
}: Readonly<{ label: string; checked: boolean; onChange: (checked: boolean) => void }>) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="accent-primary focus-visible:ring-ring size-6 shrink-0 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      />
      {label}
    </label>
  );
}

export function EventsField({ value, onChange, error }: EventsFieldProps) {
  const t = useTranslations('Webhooks.form');
  const tEvents = useTranslations('Webhooks.events');
  const tGroups = useTranslations('Webhooks.groups');
  const errorId = useId();

  return (
    <fieldset
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      className="flex flex-col gap-3"
    >
      <legend className="text-foreground mb-1.5 text-sm font-medium">{t('events')}</legend>
      <ToggleAll
        label={t('selectAll')}
        checked={value.length === WEBHOOK_EVENT_TYPES.length}
        onChange={(checked) => onChange(toggle(value, WEBHOOK_EVENT_TYPES, checked))}
      />
      {WEBHOOK_EVENT_GROUPS.map((group) => (
        <fieldset
          key={group.key}
          className="border-border flex flex-col gap-2 rounded-lg border p-3"
        >
          <legend className="text-muted-foreground px-1 text-xs font-medium uppercase">
            {tGroups(group.key)}
          </legend>
          {group.events.length > 1 ? (
            <ToggleAll
              label={t('selectGroup', { group: tGroups(group.key) })}
              checked={group.events.every((type) => value.includes(type))}
              onChange={(checked) => onChange(toggle(value, group.events, checked))}
            />
          ) : null}
          {group.events.map((type) => (
            <CheckboxField
              key={type}
              label={tEvents(WEBHOOK_EVENT_LABEL_KEYS[type])}
              hint={type}
              checked={value.includes(type)}
              onChange={(event) => onChange(toggle(value, [type], event.target.checked))}
            />
          ))}
        </fieldset>
      ))}
      {error ? (
        <p id={errorId} className="text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
