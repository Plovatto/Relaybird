import { z } from 'zod';

export const STAFF_NAMESPACE = '/staff';

export const ORG_JOIN_EVENT = 'org:join';

export const DOCUMENT_STATUS_VALUES = ['queued', 'processing', 'ready', 'failed'] as const;

const documentStatusSchema = z.object({
  documentId: z.string().min(1),
  status: z.enum(DOCUMENT_STATUS_VALUES),
  progress: z.number().int().min(0).max(100),
  errorCode: z.string().nullable(),
});

const memberRemovedSchema = z.object({ orgId: z.string().min(1) });

export const realtimeEventSchemas = {
  'document:status': documentStatusSchema,
  'member:removed': memberRemovedSchema,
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

export type OrgJoinAck = z.infer<typeof orgJoinAckSchema>;
