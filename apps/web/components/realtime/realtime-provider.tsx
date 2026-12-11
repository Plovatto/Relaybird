'use client';

import { useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCurrentOrg } from '@/components/session/session-context';
import { usePathname, useRouter } from '@/i18n/navigation';
import { refetchMe } from '@/lib/api/use-me';
import { emitWithAck } from '@/lib/realtime/emit';
import {
  parseRealtimeEvent,
  REALTIME_EVENT_NAMES,
  type RealtimeEventName,
  type RealtimeEventPayload,
} from '@/lib/realtime/events';
import {
  RealtimeContext,
  type RealtimeStatus,
  type RealtimeValue,
} from '@/lib/realtime/realtime-context';
import { createStaffSocket, type StaffSocket } from '@/lib/realtime/socket';

type AnyHandler = (payload: unknown) => void;

const INBOX_PATH = '/app/inbox';
const HOME_PATH = '/app';
const SERVER_DISCONNECT_REASON = 'io server disconnect';

function ignore(): void {
  return undefined;
}

export function RealtimeProvider({
  apiUrl = process.env.NEXT_PUBLIC_API_URL,
  children,
}: Readonly<{ apiUrl?: string | undefined; children: ReactNode }>) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const orgId = useCurrentOrg()?.organization.id;
  const configured = Boolean(apiUrl && URL.canParse(apiUrl));
  const [socketStatus, setStatus] = useState<RealtimeStatus>('connecting');
  const status: RealtimeStatus = configured ? socketStatus : 'disconnected';
  const socketRef = useRef<StaffSocket | undefined>(undefined);
  const orgIdRef = useRef(orgId);
  const joinedOrgIdRef = useRef<string | undefined>(undefined);
  const openConversationsRef = useRef(new Map<string, Set<string>>());
  const handlersRef = useRef(new Map<RealtimeEventName, Set<AnyHandler>>());
  const pathnameRef = useRef(pathname);

  useEffect(() => {
    pathnameRef.current = pathname;
  });

  const reopenConversations = useCallback((socket: StaffSocket, target: string) => {
    openConversationsRef.current.get(target)?.forEach((conversationId) => {
      emitWithAck(socket, 'conversation:open', { conversationId }).catch(ignore);
    });
  }, []);

  const join = useCallback(
    (socket: StaffSocket) => {
      const target = orgIdRef.current;
      joinedOrgIdRef.current = undefined;
      if (target === undefined) {
        return;
      }
      emitWithAck(socket, 'org:join', { orgId: target })
        .then((ack) => {
          if (!ack.ok || orgIdRef.current !== target || socketRef.current !== socket) {
            return;
          }
          joinedOrgIdRef.current = target;
          reopenConversations(socket, target);
        })
        .catch(ignore);
    },
    [reopenConversations],
  );

  const handleMemberRemoved = useCallback(
    (removedOrgId: string) => {
      queryClient.removeQueries({ queryKey: [removedOrgId] });
      openConversationsRef.current.delete(removedOrgId);
      void refetchMe(queryClient);
      if (removedOrgId === orgIdRef.current && pathnameRef.current.startsWith(INBOX_PATH)) {
        router.replace(HOME_PATH);
      }
    },
    [queryClient, router],
  );

  const handleServerDisconnect = useCallback(
    (socket: StaffSocket) => {
      void refetchMe(queryClient).then((alive) => {
        if (alive && socketRef.current === socket) {
          socket.connect();
        }
      });
    },
    [queryClient],
  );

  const lifecycleRef = useRef({ handleMemberRemoved, handleServerDisconnect });

  useEffect(() => {
    lifecycleRef.current = { handleMemberRemoved, handleServerDisconnect };
  });

  useEffect(() => {
    if (!apiUrl || !URL.canParse(apiUrl)) {
      return undefined;
    }
    const socket = createStaffSocket(apiUrl);
    socketRef.current = socket;

    socket.on('connect', () => {
      setStatus('connected');
      join(socket);
    });
    socket.on('disconnect', (reason: string) => {
      joinedOrgIdRef.current = undefined;
      setStatus('disconnected');
      if (reason === SERVER_DISCONNECT_REASON) {
        lifecycleRef.current.handleServerDisconnect(socket);
      }
    });
    socket.on('connect_error', () => setStatus('disconnected'));
    socket.io.on('reconnect_attempt', () => setStatus('connecting'));

    REALTIME_EVENT_NAMES.forEach((event) => {
      socket.on(event, (raw: unknown) => {
        const payload = parseRealtimeEvent(event, raw);
        if (payload === undefined) {
          return;
        }
        handlersRef.current.get(event)?.forEach((handler) => handler(payload));
        if (event === 'member:removed') {
          lifecycleRef.current.handleMemberRemoved((payload as { orgId: string }).orgId);
        }
      });
    });

    socket.connect();

    return () => {
      socket.removeAllListeners();
      socket.io.off('reconnect_attempt');
      socket.disconnect();
      socketRef.current = undefined;
      joinedOrgIdRef.current = undefined;
    };
  }, [apiUrl, join]);

  useEffect(() => {
    orgIdRef.current = orgId;
    const socket = socketRef.current;
    if (socket?.connected) {
      join(socket);
    }
  }, [orgId, join]);

  const subscribe = useCallback<RealtimeValue['subscribe']>((event, handler) => {
    const wrapped: AnyHandler = (payload) => handler(payload as RealtimeEventPayload<typeof event>);
    const set = handlersRef.current.get(event) ?? new Set<AnyHandler>();
    set.add(wrapped);
    handlersRef.current.set(event, set);
    return () => {
      set.delete(wrapped);
    };
  }, []);

  const emit = useCallback<RealtimeValue['emit']>(
    (event, payload, options) =>
      emitWithAck(socketRef.current, event, payload, options?.timeoutMs),
    [],
  );

  const send = useCallback<RealtimeValue['send']>((event, payload) => {
    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit(event, payload);
    }
  }, []);

  const openConversation = useCallback<RealtimeValue['openConversation']>((conversationId) => {
    const target = orgIdRef.current;
    if (target === undefined) {
      return;
    }
    const open = openConversationsRef.current.get(target) ?? new Set<string>();
    open.add(conversationId);
    openConversationsRef.current.set(target, open);
    const socket = socketRef.current;
    if (socket?.connected && joinedOrgIdRef.current === target) {
      emitWithAck(socket, 'conversation:open', { conversationId }).catch(ignore);
    }
  }, []);

  const closeConversation = useCallback<RealtimeValue['closeConversation']>((conversationId) => {
    openConversationsRef.current.forEach((open) => open.delete(conversationId));
    const socket = socketRef.current;
    if (socket?.connected && joinedOrgIdRef.current !== undefined) {
      emitWithAck(socket, 'conversation:leave', { conversationId }).catch(ignore);
    }
  }, []);

  const value = useMemo(
    () => ({ status, subscribe, emit, send, openConversation, closeConversation }),
    [status, subscribe, emit, send, openConversation, closeConversation],
  );

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}
