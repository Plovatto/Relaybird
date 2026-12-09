import { orgJoinAckSchema, parseRealtimeEvent } from './events';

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
});
