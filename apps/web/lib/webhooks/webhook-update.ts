import type { UpdateWebhookInput, WebhookEndpoint, WebhookEventType } from '@/lib/api/webhooks';

type EndpointFormValues = Readonly<{
  url: string;
  description: string;
  events: readonly WebhookEventType[];
}>;

function sameEvents(left: readonly WebhookEventType[], right: readonly WebhookEventType[]) {
  return left.length === right.length && left.every((event) => right.includes(event));
}

export function buildWebhookUpdate(
  endpoint: WebhookEndpoint,
  values: EndpointFormValues,
): UpdateWebhookInput {
  return {
    ...(values.url !== endpoint.url ? { url: values.url } : {}),
    ...(values.description !== (endpoint.description ?? '')
      ? { description: values.description || null }
      : {}),
    ...(sameEvents(values.events, endpoint.events) ? {} : { events: [...values.events] }),
  };
}
