import { type ClientEventAck, type ClientEventName, getClientEventAckSchema } from './events';
import type { StaffSocket } from './socket';

export const DEFAULT_ACK_TIMEOUT_MS = 10_000;

export type RealtimeEmitFailure = 'not_connected' | 'timeout' | 'invalid_ack';

export class RealtimeEmitError extends Error {
  readonly reason: RealtimeEmitFailure;

  constructor(reason: RealtimeEmitFailure) {
    super(`Realtime emit failed: ${reason}`);
    this.name = 'RealtimeEmitError';
    this.reason = reason;
  }
}

export function emitWithAck<E extends ClientEventName>(
  socket: StaffSocket | undefined,
  event: E,
  payload: unknown,
  timeoutMs: number = DEFAULT_ACK_TIMEOUT_MS,
): Promise<ClientEventAck<E>> {
  if (socket === undefined || !socket.connected) {
    return Promise.reject(new RealtimeEmitError('not_connected'));
  }
  return new Promise((resolve, reject) => {
    socket.timeout(timeoutMs).emit(event, payload, (error: Error | null, raw: unknown) => {
      if (error) {
        reject(new RealtimeEmitError('timeout'));
        return;
      }
      const parsed = getClientEventAckSchema(event).safeParse(raw);
      if (parsed.success) {
        resolve(parsed.data as ClientEventAck<E>);
        return;
      }
      reject(new RealtimeEmitError('invalid_ack'));
    });
  });
}
