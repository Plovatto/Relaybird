'use client';

import { useContext, useEffect, useRef } from 'react';
import type { RealtimeEventName } from './events';
import { RealtimeContext, type RealtimeHandler, type RealtimeStatus } from './realtime-context';

function useRealtimeContext() {
  const value = useContext(RealtimeContext);
  if (value === undefined) {
    throw new Error('Realtime hooks must be used inside RealtimeProvider');
  }
  return value;
}

export function useRealtimeStatus(): RealtimeStatus {
  return useRealtimeContext().status;
}

export function useRealtimeEvent<E extends RealtimeEventName>(
  event: E,
  handler: RealtimeHandler<E>,
): void {
  const { subscribe } = useRealtimeContext();
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => subscribe(event, (payload) => handlerRef.current(payload)), [event, subscribe]);
}

export function useRealtimeEmit() {
  const { emit, send } = useRealtimeContext();
  return { emit, send };
}
