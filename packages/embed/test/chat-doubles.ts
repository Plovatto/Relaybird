import type { SocketConnector } from '../src/chat/lazy-socket';
import { createTokenStore } from '../src/chat/token-store';
import type { ConversationStatus, SendMessageBody, VisitorMessage } from '../src/chat/types';
import type { VisitorApi } from '../src/chat/visitor-api';
import { VisitorError } from '../src/chat/visitor-error';
import type { VisitorSocket, VisitorSocketHandlers } from '../src/chat/visitor-socket';
import { PUBLIC_KEY, visitorMessage } from './fixtures';

export function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
}

export function tokenStoreWith(token?: string) {
  const storage = memoryStorage();
  const store = createTokenStore(PUBLIC_KEY, storage);
  if (token) {
    store.set(token);
  }
  return { store, storage };
}

export function visitorEcho(content: string, id = 'visitor-message'): VisitorMessage {
  return visitorMessage({ id, authorType: 'visitor', content });
}

export function failingReady(code: string): Promise<void> {
  const ready = Promise.reject<void>(new VisitorError(code));
  ready.catch(() => undefined);
  return ready;
}

export function fakeApi(overrides: Partial<VisitorApi> = {}): VisitorApi {
  return {
    createSession: vi.fn(() =>
      Promise.resolve({
        token: 'vt_new',
        visitor: { id: 'visitor-1', locale: 'en' as const },
        expiresAt: '2027-01-09T12:00:00.000Z',
      }),
    ),
    conversation: vi.fn(() => Promise.resolve({ conversation: null })),
    sendMessage: vi.fn((_token: string, body: SendMessageBody) =>
      Promise.resolve({
        message: visitorEcho(body.content),
        answer: null,
        status: 'ai' as const,
      }),
    ),
    feedback: vi.fn(() => Promise.resolve()),
    handoff: vi.fn(() => Promise.resolve({ status: 'waiting' as const, agentsOnline: true })),
    contact: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
    ...overrides,
  };
}

export function fakeSocket(overrides: Partial<VisitorSocket> = {}) {
  const socket: VisitorSocket = {
    ready: Promise.resolve(),
    send: vi.fn((body: SendMessageBody) => Promise.resolve(visitorEcho(body.content))),
    close: vi.fn(),
    ...overrides,
  };
  let handlers: VisitorSocketHandlers | null = null;
  const connect = vi.fn<SocketConnector>((options) => {
    handlers = options.handlers;
    return Promise.resolve(socket);
  });

  const live = (): VisitorSocketHandlers => {
    if (!handlers) {
      throw new Error('the fake socket was never connected');
    }
    return handlers;
  };

  return {
    socket,
    connect,
    message: (message: VisitorMessage) => live().onMessage(message),
    delta: (messageId: string, text: string) => live().onDelta(messageId, text),
    done: (message: VisitorMessage) => live().onDone(message),
    typing: (isTyping: boolean) => live().onTyping(isTyping),
    status: (status: ConversationStatus) => live().onStatus(status),
    reconnect: () => live().onReconnect(),
    refuse: (code: string) => live().onRefused(code),
  };
}
