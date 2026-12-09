'use client';

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCurrentOrg } from '@/components/session/session-context';
import {
  ORG_JOIN_EVENT,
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

export function RealtimeProvider({
  apiUrl = process.env.NEXT_PUBLIC_API_URL,
  children,
}: Readonly<{ apiUrl?: string | undefined; children: ReactNode }>) {
  const orgId = useCurrentOrg()?.organization.id;
  const configured = Boolean(apiUrl && URL.canParse(apiUrl));
  const [socketStatus, setStatus] = useState<RealtimeStatus>('connecting');
  const status: RealtimeStatus = configured ? socketStatus : 'disconnected';
  const socketRef = useRef<StaffSocket | undefined>(undefined);
  const orgIdRef = useRef(orgId);
  const handlersRef = useRef(new Map<RealtimeEventName, Set<AnyHandler>>());

  const join = useCallback((socket: StaffSocket) => {
    const target = orgIdRef.current;
    if (target === undefined) {
      return;
    }
    socket.emit(ORG_JOIN_EVENT, { orgId: target }, () => undefined);
  }, []);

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
    socket.on('disconnect', () => setStatus('disconnected'));
    socket.on('connect_error', () => setStatus('disconnected'));
    socket.io.on('reconnect_attempt', () => setStatus('connecting'));

    REALTIME_EVENT_NAMES.forEach((event) => {
      socket.on(event, (raw: unknown) => {
        const payload = parseRealtimeEvent(event, raw);
        if (payload === undefined) {
          return;
        }
        handlersRef.current.get(event)?.forEach((handler) => handler(payload));
      });
    });

    socket.connect();

    return () => {
      socket.removeAllListeners();
      socket.io.off('reconnect_attempt');
      socket.disconnect();
      socketRef.current = undefined;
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

  const value = useMemo(() => ({ status, subscribe }), [status, subscribe]);

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}
