import { z } from 'zod';
import '@/lib/zod/jitless';
import {
  conversationRefSchema,
  conversationSeenSchema,
  conversationUpsertSchema,
  messageDeltaSchema,
  messageSendAckSchema,
  messageSendSchema,
  presenceSetSchema,
  presenceUpdateSchema,
  simpleAckSchema,
  staffMessageSchema,
  typingClientSchema,
  typingPayloadSchema,
} from './staff-payloads';

export const STAFF_NAMESPACE = '/staff';

export const ORG_JOIN_EVENT = 'org:join';

const DOCUMENT_STATUS_VALUES = ['queued', 'processing', 'ready', 'failed'] as const;

const DOCUMENT_ERROR_CODE_VALUES = [
  'DOCUMENT_NO_TEXT',
  'DOCUMENT_ENCRYPTED',
  'DOCUMENT_TOO_LARGE',
  'URL_BLOCKED',
  'URL_UNREACHABLE',
  'PLAN_LIMIT_REACHED',
  'PROCESSING_FAILED',
] as const;

const documentStatusSchema = z.object({
  documentId: z.string().min(1),
  status: z.enum(DOCUMENT_STATUS_VALUES),
  progress: z.number().int().min(0).max(100),
  errorCode: z.enum(DOCUMENT_ERROR_CODE_VALUES).nullable(),
});

const memberRemovedSchema = z.object({ orgId: z.string().min(1) });

const realtimeEventSchemas = {
  'document:status': documentStatusSchema,
  'member:removed': memberRemovedSchema,
  'conversation:upsert': conversationUpsertSchema,
  'message:new': staffMessageSchema,
  'message:delta': messageDeltaSchema,
  typing: typingPayloadSchema,
  'conversation:seen': conversationSeenSchema,
  'presence:update': presenceUpdateSchema,
} as const;

export type RealtimeEventName = keyof typeof realtimeEventSchemas;

export type RealtimeEventPayload<E extends RealtimeEventName> = z.infer<
  (typeof realtimeEventSchemas)[E]
>;

export const REALTIME_EVENT_NAMES = Object.keys(realtimeEventSchemas) as RealtimeEventName[];

export function parseRealtimeEvent<E extends RealtimeEventName>(
  event: E,
  raw: unknown,
): RealtimeEventPayload<E> | undefined {
  const result = realtimeEventSchemas[event].safeParse(raw);
  return result.success ? (result.data as RealtimeEventPayload<E>) : undefined;
}

export const orgJoinAckSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true) }),
  z.object({
    ok: z.literal(false),
    code: z.enum(['VALIDATION_FAILED', 'NOT_FOUND', 'RATE_LIMITED', 'INTERNAL_ERROR']),
  }),
]);

export const orgJoinPayloadSchema = z.object({ orgId: z.string().min(1) });

const clientEventSchemas = {
  'org:join': { payload: orgJoinPayloadSchema, ack: orgJoinAckSchema },
  'conversation:open': { payload: conversationRefSchema, ack: simpleAckSchema },
  'conversation:leave': { payload: conversationRefSchema, ack: simpleAckSchema },
  'message:send': { payload: messageSendSchema, ack: messageSendAckSchema },
  'presence:set': { payload: presenceSetSchema, ack: simpleAckSchema },
} as const;

export type ClientEventName = keyof typeof clientEventSchemas;

export type ClientEventPayload<E extends ClientEventName> = z.input<
  (typeof clientEventSchemas)[E]['payload']
>;

export type ClientEventAck<E extends ClientEventName> = z.infer<
  (typeof clientEventSchemas)[E]['ack']
>;

const clientSendSchemas = { typing: typingClientSchema } as const;

export type ClientSendName = keyof typeof clientSendSchemas;

export type ClientSendPayload<E extends ClientSendName> = z.input<(typeof clientSendSchemas)[E]>;

export function getClientEventAckSchema<E extends ClientEventName>(event: E) {
  return clientEventSchemas[event].ack;
}
