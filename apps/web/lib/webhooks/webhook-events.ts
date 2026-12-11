import type { WebhookEventType } from '@/lib/api/webhooks';

export const WEBHOOK_EVENT_GROUPS = [
  {
    key: 'conversations',
    events: [
      'conversation.created',
      'conversation.handoff_requested',
      'conversation.assigned',
      'conversation.closed',
    ],
  },
  { key: 'messages', events: ['message.created'] },
  { key: 'contacts', events: ['contact.captured'] },
  { key: 'documents', events: ['document.ready', 'document.failed'] },
] as const satisfies readonly Readonly<{
  key: string;
  events: readonly WebhookEventType[];
}>[];

export const WEBHOOK_EVENT_LABEL_KEYS = {
  'conversation.created': 'conversationCreated',
  'conversation.handoff_requested': 'conversationHandoffRequested',
  'conversation.assigned': 'conversationAssigned',
  'conversation.closed': 'conversationClosed',
  'message.created': 'messageCreated',
  'contact.captured': 'contactCaptured',
  'document.ready': 'documentReady',
  'document.failed': 'documentFailed',
} as const satisfies Record<WebhookEventType, string>;

export const WEBHOOK_EVENT_TYPES = Object.keys(WEBHOOK_EVENT_LABEL_KEYS) as WebhookEventType[];

export const WEBHOOK_LIMITS = {
  urlMaxLength: 2048,
  descriptionMaxLength: 200,
  endpointsByPlan: { free: 1, pro: 5 },
} as const;
