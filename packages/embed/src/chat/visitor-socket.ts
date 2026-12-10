import { io } from 'socket.io-client';
import {
  isDeltaPayload,
  isRecord,
  isStatusPayload,
  isTypingPayload,
  isVisitorMessage,
} from './guards';
import type { ConversationStatus, SendMessageBody, VisitorMessage } from './types';
import { VisitorError } from './visitor-error';

export const VISITOR_NAMESPACE = '/visitor';
export const SEND_TIMEOUT_MS = 15_000;

export type VisitorSocketHandlers = Readonly<{
  onMessage: (message: VisitorMessage) => void;
  onDelta: (messageId: string, text: string) => void;
  onDone: (message: VisitorMessage) => void;
  onTyping: (isTyping: boolean) => void;
  onStatus: (status: ConversationStatus) => void;
  onReconnect: () => void;
  onRefused: (code: string) => void;
}>;

export type VisitorSocketOptions = Readonly<{
  apiUrl: string;
  token: string;
  publicKey: string;
  pageOrigin?: string | undefined;
  handlers: VisitorSocketHandlers;
}>;

export type VisitorSocket = Readonly<{
  ready: Promise<void>;
  send: (payload: SendMessageBody) => Promise<VisitorMessage>;
  close: () => void;
}>;

function refusalCode(error: unknown): string {
  if (isRecord(error) && isRecord(error.data) && typeof error.data.code === 'string') {
    return error.data.code;
  }
  return 'NETWORK_ERROR';
}

function parseAck(ack: unknown): VisitorMessage {
  if (isRecord(ack) && ack.ok === true && isVisitorMessage(ack.message)) {
    return ack.message;
  }
  if (isRecord(ack) && ack.ok === false && typeof ack.code === 'string') {
    throw new VisitorError(
      ack.code,
      typeof ack.retryAfterSeconds === 'number' ? ack.retryAfterSeconds : undefined,
    );
  }
  throw new VisitorError('INTERNAL_ERROR');
}

export function connectVisitorSocket({
  apiUrl,
  token,
  publicKey,
  pageOrigin,
  handlers,
}: VisitorSocketOptions): VisitorSocket {
  const socket = io(`${apiUrl}${VISITOR_NAMESPACE}`, {
    auth: { token, publicKey, ...(pageOrigin ? { pageOrigin } : {}) },
    transports: ['websocket'],
    withCredentials: false,
  });

  let settled = false;
  let connectedBefore = false;
  const ready = new Promise<void>((resolve, reject) => {
    socket.on('connect', () => {
      if (connectedBefore) {
        handlers.onReconnect();
      }
      connectedBefore = true;
      if (!settled) {
        settled = true;
        resolve();
      }
    });
    socket.on('connect_error', (error: unknown) => {
      const code = refusalCode(error);
      if (!settled) {
        settled = true;
        reject(new VisitorError(code));
      }
      if (!socket.active) {
        handlers.onRefused(code);
      }
    });
  });
  ready.catch(() => undefined);

  socket.on('message:new', (payload: unknown) => {
    if (isVisitorMessage(payload)) handlers.onMessage(payload);
  });
  socket.on('message:delta', (payload: unknown) => {
    if (isDeltaPayload(payload)) handlers.onDelta(payload.messageId, payload.text);
  });
  socket.on('message:done', (payload: unknown) => {
    if (isVisitorMessage(payload)) handlers.onDone(payload);
  });
  socket.on('typing', (payload: unknown) => {
    if (isTypingPayload(payload)) handlers.onTyping(payload.isTyping);
  });
  socket.on('conversation:status', (payload: unknown) => {
    if (isStatusPayload(payload)) handlers.onStatus(payload.status);
  });

  return {
    ready,
    send: (payload) =>
      new Promise<VisitorMessage>((resolve, reject) => {
        socket
          .timeout(SEND_TIMEOUT_MS)
          .emit('message:send', payload, (timedOut: Error | null, ack: unknown) => {
            if (timedOut) {
              reject(new VisitorError('NETWORK_ERROR'));
              return;
            }
            try {
              resolve(parseAck(ack));
            } catch (error) {
              reject(error);
            }
          });
      }),
    close: () => {
      socket.removeAllListeners();
      socket.disconnect();
    },
  };
}
