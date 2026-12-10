import type { WidgetLocale } from '@relaybird/loader/config';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { chatReducer, initialChatState } from './chat-state';
import { newClientId } from './client-id';
import { connectLazily, type SocketConnector } from './lazy-socket';
import { createTokenStore, type TokenStore } from './token-store';
import {
  MESSAGE_MAX_LENGTH,
  type ContactBody,
  type FeedbackValue,
  type HandoffReason,
  type HandoffResponse,
} from './types';
import { createVisitorApi, type VisitorApi } from './visitor-api';
import {
  codeOf,
  NETWORK_ERROR,
  SESSION_INVALID,
  VisitorError,
  WIDGET_DISABLED,
} from './visitor-error';
import type { VisitorSocket } from './visitor-socket';

export const SOCKET_READY_TIMEOUT_MS = 8000;

export type ChatError = Readonly<{ code: string; retryAfterSeconds?: number | undefined }>;

export type ChatPage = Readonly<{ origin: string; pageUrl: string }>;

export type UseChatDependencies = Readonly<{
  api?: VisitorApi;
  tokenStore?: TokenStore;
  connect?: SocketConnector;
}>;

type UseChatOptions = UseChatDependencies &
  Readonly<{
    apiUrl: string | undefined;
    publicKey: string;
    locale: WidgetLocale;
    getPage: () => ChatPage | null;
    onIncoming?: () => void;
  }>;

function pageUrlOf(page: ChatPage | null): string | undefined {
  if (page === null || !URL.canParse(page.pageUrl)) {
    return undefined;
  }
  const { protocol } = new URL(page.pageUrl);
  return protocol === 'https:' || protocol === 'http:' ? page.pageUrl : undefined;
}

function withTimeout<T>(promise: Promise<T>, milliseconds: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new VisitorError(NETWORK_ERROR)), milliseconds);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (failure: unknown) => {
        clearTimeout(timer);
        reject(failure instanceof Error ? failure : new VisitorError(NETWORK_ERROR));
      },
    );
  });
}

export function useChat({
  apiUrl,
  publicKey,
  locale,
  getPage,
  onIncoming,
  api,
  tokenStore,
  connect = connectLazily,
}: UseChatOptions) {
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const [error, setError] = useState<ChatError | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [agentsOnline, setAgentsOnline] = useState<boolean | null>(null);
  const [contactSaved, setContactSaved] = useState(false);
  const socketRef = useRef<Promise<VisitorSocket | null> | null>(null);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const onIncomingRef = useRef(onIncoming);
  onIncomingRef.current = onIncoming;
  const getPageRef = useRef(getPage);
  getPageRef.current = getPage;

  const reportFailure = useCallback((failure: unknown) => {
    const code = codeOf(failure);
    if (code === WIDGET_DISABLED) {
      setUnavailable(true);
      return;
    }
    setError({
      code,
      retryAfterSeconds: failure instanceof VisitorError ? failure.retryAfterSeconds : undefined,
    });
  }, []);

  const store = useMemo(() => tokenStore ?? createTokenStore(publicKey), [tokenStore, publicKey]);
  const client = useMemo(
    () => api ?? (apiUrl ? createVisitorApi({ apiUrl, publicKey }) : null),
    [api, apiUrl, publicKey],
  );

  const closeSocket = useCallback(() => {
    const pending = socketRef.current;
    socketRef.current = null;
    void pending?.then(
      (socket) => socket?.close(),
      () => undefined,
    );
  }, []);

  const dropSession = useCallback(() => {
    store.clear();
    closeSocket();
  }, [store, closeSocket]);

  const restore = useCallback(
    async (token: string) => {
      if (!client) return;
      const { conversation } = await client.conversation(token);
      if (conversation) {
        dispatch({ type: 'restore', messages: conversation.messages, status: conversation.status });
      }
    },
    [client],
  );

  const openSocket = useCallback(
    async (token: string): Promise<VisitorSocket | null> => {
      if (!apiUrl) return null;
      const socket = await connect({
        apiUrl,
        token,
        publicKey,
        pageOrigin: getPageRef.current()?.origin,
        handlers: {
          onMessage: (message) => {
            dispatch({ type: 'message', message });
            if (message.authorType === 'agent') onIncomingRef.current?.();
          },
          onDelta: (messageId, text) => dispatch({ type: 'delta', messageId, text }),
          onDone: (message) => {
            dispatch({ type: 'done', message });
            onIncomingRef.current?.();
          },
          onTyping: (isTyping) => dispatch({ type: 'typing', isTyping }),
          onStatus: (status) => dispatch({ type: 'status', status }),
          onReconnect: () => {
            void restore(token).catch(() => undefined);
          },
          onRefused: (code) => {
            if (code === WIDGET_DISABLED) setUnavailable(true);
            dropSession();
          },
        },
      });
      try {
        await withTimeout(socket.ready, SOCKET_READY_TIMEOUT_MS);
        return socket;
      } catch (failure) {
        socket.close();
        const code = codeOf(failure);
        if (code === SESSION_INVALID || code === WIDGET_DISABLED) throw failure;
        return null;
      }
    },
    [apiUrl, publicKey, connect, restore, dropSession],
  );

  const ensureSocket = useCallback(
    (token: string): Promise<VisitorSocket | null> => {
      if (socketRef.current) return socketRef.current;
      const pending = openSocket(token);
      socketRef.current = pending;
      const forget = () => {
        if (socketRef.current === pending) socketRef.current = null;
      };
      pending.then((socket) => {
        if (!socket) forget();
      }, forget);
      return pending;
    },
    [openSocket],
  );

  const ensureToken = useCallback(async (): Promise<string> => {
    const stored = store.get();
    if (stored) return stored;
    if (!client) throw new VisitorError(WIDGET_DISABLED);
    const pageOrigin = getPageRef.current()?.origin;
    const session = await client.createSession({
      locale,
      ...(pageOrigin ? { pageOrigin } : {}),
    });
    store.set(session.token);
    return session.token;
  }, [store, client, locale]);

  const attempt = useCallback(
    async (content: string, clientId: string): Promise<void> => {
      if (!client) throw new VisitorError(WIDGET_DISABLED);
      const token = await ensureToken();
      const socket = await ensureSocket(token);
      const pageUrl = pageUrlOf(getPageRef.current());
      const body = { content, clientId, ...(pageUrl ? { pageUrl } : {}) };
      if (socket) {
        const message = await socket.send(body);
        dispatch({ type: 'message', message, clientId });
        return;
      }
      const sent = await client.sendMessage(token, body);
      dispatch({ type: 'message', message: sent.message, clientId });
      if (sent.answer) {
        dispatch({ type: 'done', message: sent.answer });
        onIncomingRef.current?.();
      }
      dispatch({ type: 'status', status: sent.status });
    },
    [client, ensureToken, ensureSocket],
  );

  const deliver = useCallback(
    async (content: string, clientId: string): Promise<void> => {
      try {
        await attempt(content, clientId);
      } catch (failure) {
        if (codeOf(failure) !== SESSION_INVALID) throw failure;
        dropSession();
        await attempt(content, clientId);
      }
    },
    [attempt, dropSession],
  );

  const sendMessage = useCallback(
    (text: string): Promise<boolean> => {
      const content = text.trim();
      if (content === '' || content.length > MESSAGE_MAX_LENGTH) {
        return Promise.resolve(false);
      }
      const clientId = newClientId();
      setError(null);
      dispatch({ type: 'pending', clientId, content });
      const run = queueRef.current.then(async () => {
        try {
          await deliver(content, clientId);
          return true;
        } catch (failure) {
          dispatch({ type: 'rejected', clientId });
          reportFailure(failure);
          return false;
        }
      });
      queueRef.current = run;
      return run;
    },
    [deliver, reportFailure],
  );

  const withSession = useCallback(
    async <T>(run: (visitorApi: VisitorApi, token: string) => Promise<T>): Promise<T> => {
      const token = store.get();
      if (!client || !token) throw new VisitorError(SESSION_INVALID);
      try {
        return await run(client, token);
      } catch (failure) {
        if (codeOf(failure) === SESSION_INVALID) dropSession();
        throw failure;
      }
    },
    [store, client, dropSession],
  );

  const rate = useCallback(
    async (messageId: string, value: FeedbackValue): Promise<void> => {
      const previous = state.messages.find((message) => message.id === messageId)?.feedback ?? null;
      const next = previous === value ? null : value;
      setError(null);
      dispatch({ type: 'feedback', messageId, value: next });
      try {
        await withSession((visitorApi, token) =>
          visitorApi.feedback(token, { messageId, value: next }),
        );
      } catch (failure) {
        dispatch({ type: 'feedback', messageId, value: previous });
        reportFailure(failure);
      }
    },
    [state.messages, withSession, reportFailure],
  );

  const requestHandoff = useCallback(
    async (reason: HandoffReason): Promise<HandoffResponse | null> => {
      setError(null);
      try {
        const handoff = await withSession((visitorApi, token) =>
          visitorApi.handoff(token, { reason }),
        );
        setAgentsOnline(handoff.agentsOnline);
        dispatch({ type: 'status', status: handoff.status });
        return handoff;
      } catch (failure) {
        reportFailure(failure);
        return null;
      }
    },
    [withSession, reportFailure],
  );

  const saveContact = useCallback(
    async (contact: ContactBody): Promise<string | null> => {
      try {
        await withSession((visitorApi, token) => visitorApi.contact(token, contact));
        setContactSaved(true);
        return null;
      } catch (failure) {
        return codeOf(failure);
      }
    },
    [withSession],
  );

  const closeConversation = useCallback(async (): Promise<boolean> => {
    setError(null);
    try {
      await withSession((visitorApi, token) => visitorApi.close(token));
      dispatch({ type: 'status', status: 'closed' });
      return true;
    } catch (failure) {
      reportFailure(failure);
      return false;
    }
  }, [withSession, reportFailure]);

  const startNewConversation = useCallback(() => {
    dispatch({ type: 'reset' });
    setAgentsOnline(null);
    setContactSaved(false);
    setError(null);
  }, []);

  useEffect(() => {
    const token = store.get();
    if (!token || !client) return undefined;
    let cancelled = false;
    void (async () => {
      try {
        await Promise.all([restore(token), ensureSocket(token)]);
      } catch (failure) {
        if (cancelled) return;
        const code = codeOf(failure);
        if (code === SESSION_INVALID) dropSession();
        if (code === WIDGET_DISABLED) setUnavailable(true);
      }
    })();
    return () => {
      cancelled = true;
      closeSocket();
    };
  }, [store, client, restore, ensureSocket, dropSession, closeSocket]);

  return {
    messages: state.messages,
    pending: state.pending,
    typing: state.typing,
    status: state.status,
    error,
    unavailable,
    agentsOnline,
    contactSaved,
    sendMessage,
    rate,
    requestHandoff,
    saveContact,
    closeConversation,
    startNewConversation,
  };
}
