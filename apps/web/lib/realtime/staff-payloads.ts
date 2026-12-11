import { z } from 'zod';
import '@/lib/zod/jitless';

const CONVERSATION_STATUS_VALUES = ['ai', 'waiting', 'assigned', 'closed'] as const;

const HANDOFF_REASON_VALUES = [
  'visitor_request',
  'expression',
  'two_fallbacks',
  'quota',
  'ai_unavailable',
] as const;

const CONVERSATION_CLOSER_VALUES = ['visitor', 'agent', 'system'] as const;

const CONVERSATION_CHANGE_VALUES = [
  'created',
  'message',
  'queued',
  'assigned',
  'released',
  'returned',
  'closed',
  'contact',
] as const;

const MESSAGE_AUTHOR_VALUES = ['visitor', 'ai', 'agent', 'system'] as const;

const MESSAGE_OUTCOME_VALUES = [
  'answered',
  'cached',
  'no_match',
  'fallback',
  'quota_exceeded',
  'ai_unavailable',
  'handoff_requested',
] as const;

const STAFF_ACK_CODE_VALUES = [
  'VALIDATION_FAILED',
  'NOT_FOUND',
  'FORBIDDEN',
  'CONVERSATION_CLOSED',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
] as const;

const idSchema = z.string().min(1);
const timestampSchema = z.string().min(1);

const conversationStatusSchema = z.enum(CONVERSATION_STATUS_VALUES);

const staffMemberRefSchema = z.object({
  membershipId: idSchema,
  displayName: z.string(),
});

export const conversationSummarySchema = z.object({
  id: idSchema,
  status: conversationStatusSchema,
  locale: z.enum(['en', 'pt']),
  createdAt: timestampSchema,
  lastMessageAt: timestampSchema,
  visitor: z.object({
    id: idSchema,
    name: z.string().nullable(),
    hasContact: z.boolean(),
  }),
  assignee: staffMemberRefSchema.nullable(),
  handoffReason: z.enum(HANDOFF_REASON_VALUES).nullable(),
  handoffAt: timestampSchema.nullable(),
  assignedAt: timestampSchema.nullable(),
  closedAt: timestampSchema.nullable(),
  closedBy: z.enum(CONVERSATION_CLOSER_VALUES).nullable(),
  lastMessage: z
    .object({
      authorType: z.enum(MESSAGE_AUTHOR_VALUES),
      preview: z.string(),
      createdAt: timestampSchema,
    })
    .nullable(),
});

export const conversationUpsertSchema = conversationSummarySchema.extend({
  change: z.enum(CONVERSATION_CHANGE_VALUES),
});

const citationSchema = z.object({
  ordinal: z.number().int(),
  documentId: idSchema.nullable(),
  documentTitle: z.string(),
  snippet: z.string(),
  sourceUrl: z.string().nullable(),
  score: z.number(),
});

export const staffMessageSchema = z.object({
  id: idSchema,
  conversationId: idSchema,
  authorType: z.enum(MESSAGE_AUTHOR_VALUES),
  author: staffMemberRefSchema.nullable(),
  isInternalNote: z.boolean(),
  content: z.string(),
  status: z.enum(['streaming', 'final']),
  outcome: z.enum(MESSAGE_OUTCOME_VALUES).nullable(),
  feedback: z.enum(['helpful', 'not_helpful']).nullable(),
  clientId: z.string().nullable(),
  createdAt: timestampSchema,
  citations: z.array(citationSchema),
});

export const messageDeltaSchema = z.object({
  conversationId: idSchema,
  messageId: idSchema,
  text: z.string(),
});

export const typingPayloadSchema = z.object({
  conversationId: idSchema,
  isTyping: z.boolean(),
  by: z.enum(['visitor', 'agent']),
  membershipId: idSchema.nullable(),
});

export const conversationSeenSchema = z.object({
  conversationId: idSchema,
  seenAt: timestampSchema,
});

const presenceStatusSchema = z.enum(['online', 'away']);

export const presenceUpdateSchema = z.object({
  membershipId: idSchema,
  status: z.enum(['online', 'away', 'offline']),
});

export const conversationRefSchema = z.object({ conversationId: idSchema });

export const typingClientSchema = z.object({
  conversationId: idSchema,
  isTyping: z.boolean(),
});

export const messageSendSchema = z.object({
  conversationId: idSchema,
  content: z.string(),
  isInternalNote: z.boolean(),
  clientId: z.string().min(1),
});

export const presenceSetSchema = z.object({ status: presenceStatusSchema });

const staffAckCodeSchema = z.enum(STAFF_ACK_CODE_VALUES);

export const simpleAckSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true) }),
  z.object({ ok: z.literal(false), code: staffAckCodeSchema }),
]);

export const messageSendAckSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), message: staffMessageSchema }),
  z.object({ ok: z.literal(false), code: staffAckCodeSchema }),
]);
