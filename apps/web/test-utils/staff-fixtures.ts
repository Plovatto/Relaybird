import type { RealtimeEventPayload } from '@/lib/realtime/events';

export type ConversationUpsertPayload = RealtimeEventPayload<'conversation:upsert'>;
export type StaffMessagePayload = RealtimeEventPayload<'message:new'>;

export function buildConversationUpsert(
  overrides: Partial<ConversationUpsertPayload> = {},
): ConversationUpsertPayload {
  return {
    id: 'conv-1',
    status: 'waiting',
    locale: 'en',
    createdAt: '2026-12-10T10:00:00.000Z',
    lastMessageAt: '2026-12-10T10:05:00.000Z',
    visitor: { id: 'visitor-1', name: 'Ana', hasContact: false },
    assignee: null,
    handoffReason: 'visitor_request',
    handoffAt: '2026-12-10T10:04:00.000Z',
    assignedAt: null,
    closedAt: null,
    closedBy: null,
    lastMessage: { authorType: 'visitor', preview: 'Hello', createdAt: '2026-12-10T10:05:00.000Z' },
    change: 'queued',
    ...overrides,
  };
}

export function buildStaffMessage(
  overrides: Partial<StaffMessagePayload> = {},
): StaffMessagePayload {
  return {
    id: 'msg-1',
    conversationId: 'conv-1',
    authorType: 'agent',
    author: { membershipId: 'mem-1', displayName: 'Bia' },
    isInternalNote: false,
    content: 'Hi there',
    status: 'final',
    outcome: null,
    feedback: null,
    clientId: 'client-1',
    createdAt: '2026-12-10T10:06:00.000Z',
    citations: [],
    ...overrides,
  };
}
