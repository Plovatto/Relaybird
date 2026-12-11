import { buildConversationUpsert, buildStaffMessage } from '@/test-utils/staff-fixtures';
import { getClientEventAckSchema, orgJoinAckSchema, parseRealtimeEvent } from './events';

describe('realtime events', () => {
  it('RF-DOC-07 parses a valid document:status payload', () => {
    const payload = { documentId: 'doc-1', status: 'processing', progress: 40, errorCode: null };

    expect(parseRealtimeEvent('document:status', payload)).toEqual(payload);
  });

  it('RF-DOC-07 drops payloads that do not match the catalog', () => {
    expect(parseRealtimeEvent('document:status', { documentId: 'doc-1' })).toBeUndefined();
    expect(
      parseRealtimeEvent('document:status', {
        documentId: 'doc-1',
        status: 'unknown',
        progress: 10,
        errorCode: null,
      }),
    ).toBeUndefined();
    expect(parseRealtimeEvent('member:removed', null)).toBeUndefined();
  });

  it('RF-DOC-14 accepts a document failure code and drops an unknown one', () => {
    const failed = { documentId: 'doc-1', status: 'failed', progress: 40 };

    expect(
      parseRealtimeEvent('document:status', { ...failed, errorCode: 'DOCUMENT_ENCRYPTED' }),
    ).toEqual({ ...failed, errorCode: 'DOCUMENT_ENCRYPTED' });
    expect(
      parseRealtimeEvent('document:status', { ...failed, errorCode: 'SOMETHING_ELSE' }),
    ).toBeUndefined();
  });

  it('parses member:removed', () => {
    expect(parseRealtimeEvent('member:removed', { orgId: 'org-1' })).toEqual({ orgId: 'org-1' });
  });

  it('accepts the two ack shapes and rejects others', () => {
    expect(orgJoinAckSchema.safeParse({ ok: true }).success).toBe(true);
    expect(orgJoinAckSchema.safeParse({ ok: false, code: 'NOT_FOUND' }).success).toBe(true);
    expect(orgJoinAckSchema.safeParse({ ok: false, code: 'OTHER' }).success).toBe(false);
  });

  it('RF-HUM-01 parses conversation:upsert and drops an unknown change or status', () => {
    const upsert = buildConversationUpsert();

    expect(parseRealtimeEvent('conversation:upsert', upsert)).toEqual(upsert);
    expect(
      parseRealtimeEvent('conversation:upsert', { ...upsert, change: 'exploded' }),
    ).toBeUndefined();
    expect(
      parseRealtimeEvent('conversation:upsert', { ...upsert, status: 'archived' }),
    ).toBeUndefined();
    expect(parseRealtimeEvent('conversation:upsert', { id: 'conv-1' })).toBeUndefined();
  });

  it('RF-HUM-01 parses an assigned conversation with its assignee and last message', () => {
    const upsert = buildConversationUpsert({
      status: 'assigned',
      change: 'assigned',
      assignee: { membershipId: 'mem-1', displayName: 'Bia' },
      assignedAt: '2026-12-10T10:06:00.000Z',
    });

    expect(parseRealtimeEvent('conversation:upsert', upsert)).toEqual(upsert);
  });

  it('RF-HUM-03 parses message:new and drops one without citations', () => {
    const message = buildStaffMessage({
      authorType: 'ai',
      author: null,
      outcome: 'answered',
      citations: [
        {
          ordinal: 1,
          documentId: null,
          documentTitle: 'Pricing',
          snippet: 'Plans start at 10',
          sourceUrl: null,
          score: 0.8,
        },
      ],
    });

    expect(parseRealtimeEvent('message:new', message)).toEqual(message);
    expect(parseRealtimeEvent('message:new', { ...message, citations: undefined })).toBeUndefined();
  });

  it('RF-HUM-03 parses message:delta, typing, conversation:seen and presence:update', () => {
    const delta = { conversationId: 'conv-1', messageId: 'msg-1', text: 'Hel' };
    const typing = { conversationId: 'conv-1', isTyping: true, by: 'visitor', membershipId: null };
    const seen = { conversationId: 'conv-1', seenAt: '2026-12-10T10:07:00.000Z' };
    const presence = { membershipId: 'mem-1', status: 'offline' };

    expect(parseRealtimeEvent('message:delta', delta)).toEqual(delta);
    expect(parseRealtimeEvent('typing', typing)).toEqual(typing);
    expect(parseRealtimeEvent('conversation:seen', seen)).toEqual(seen);
    expect(parseRealtimeEvent('presence:update', presence)).toEqual(presence);
  });

  it('drops invalid payloads of the other staff events', () => {
    expect(parseRealtimeEvent('message:delta', { conversationId: 'conv-1' })).toBeUndefined();
    expect(
      parseRealtimeEvent('typing', { conversationId: 'conv-1', isTyping: true, by: 'bot' }),
    ).toBeUndefined();
    expect(parseRealtimeEvent('conversation:seen', { conversationId: 'conv-1' })).toBeUndefined();
    expect(
      parseRealtimeEvent('presence:update', { membershipId: 'mem-1', status: 'busy' }),
    ).toBeUndefined();
  });

  it('parses the staff acks of the client events', () => {
    const open = getClientEventAckSchema('conversation:open');
    const send = getClientEventAckSchema('message:send');
    const message = buildStaffMessage();

    expect(open.safeParse({ ok: true }).success).toBe(true);
    expect(open.safeParse({ ok: false, code: 'CONVERSATION_CLOSED' }).success).toBe(true);
    expect(open.safeParse({ ok: false, code: 'OTHER' }).success).toBe(false);
    expect(send.safeParse({ ok: true, message }).success).toBe(true);
    expect(send.safeParse({ ok: true }).success).toBe(false);
    expect(send.safeParse({ ok: false, code: 'RATE_LIMITED' }).success).toBe(true);
    expect(getClientEventAckSchema('presence:set').safeParse({ ok: true }).success).toBe(true);
  });
});
