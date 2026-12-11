import { emitWithAck, RealtimeEmitError } from './emit';
import type { StaffSocket } from './socket';

type AckCallback = (error: Error | null, raw: unknown) => void;

function buildSocket(connected = true) {
  const calls: { event: string; payload: unknown; timeoutMs: number }[] = [];
  let callback: AckCallback | undefined;
  const socket = {
    connected,
    timeout: (timeoutMs: number) => ({
      emit: (event: string, payload: unknown, ack: AckCallback) => {
        calls.push({ event, payload, timeoutMs });
        callback = ack;
      },
    }),
  } as unknown as StaffSocket;
  return { socket, calls, respond: (error: Error | null, raw?: unknown) => callback?.(error, raw) };
}

describe('emitWithAck', () => {
  it('resolves the parsed ack with the default timeout', async () => {
    const { socket, calls, respond } = buildSocket();

    const pending = emitWithAck(socket, 'conversation:open', { conversationId: 'conv-1' });
    respond(null, { ok: false, code: 'NOT_FOUND' });

    await expect(pending).resolves.toEqual({ ok: false, code: 'NOT_FOUND' });
    expect(calls).toEqual([
      { event: 'conversation:open', payload: { conversationId: 'conv-1' }, timeoutMs: 10_000 },
    ]);
  });

  it('uses the given timeout', () => {
    const { socket, calls } = buildSocket();

    void emitWithAck(socket, 'presence:set', { status: 'away' }, 500).catch(() => undefined);

    expect(calls[0]?.timeoutMs).toBe(500);
  });

  it('rejects with timeout when the server does not answer', async () => {
    const { socket, respond } = buildSocket();

    const pending = emitWithAck(socket, 'presence:set', { status: 'away' });
    respond(new Error('operation has timed out'));

    await expect(pending).rejects.toMatchObject({ name: 'RealtimeEmitError', reason: 'timeout' });
  });

  it('rejects when the ack does not match the catalog', async () => {
    const { socket, respond } = buildSocket();

    const pending = emitWithAck(socket, 'presence:set', { status: 'away' });
    respond(null, { ok: false, code: 'SOMETHING_ELSE' });

    await expect(pending).rejects.toBeInstanceOf(RealtimeEmitError);
    await expect(pending).rejects.toMatchObject({ reason: 'invalid_ack' });
  });

  it('rejects without a connected socket', async () => {
    await expect(
      emitWithAck(undefined, 'presence:set', { status: 'away' }),
    ).rejects.toMatchObject({ reason: 'not_connected' });
    await expect(
      emitWithAck(buildSocket(false).socket, 'presence:set', { status: 'away' }),
    ).rejects.toMatchObject({ reason: 'not_connected' });
  });
});
