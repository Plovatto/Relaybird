import { act } from '@testing-library/react';
import type { DocumentStatusUpdate } from '@/lib/api/documents';
import type { RealtimeEventName, RealtimeEventPayload } from '@/lib/realtime/events';
import type { RealtimeStatus, RealtimeValue } from '@/lib/realtime/realtime-context';

type Listener = (payload: unknown) => void;

export function createNoopRealtimeValue(status: RealtimeStatus = 'connected'): RealtimeValue {
  return {
    status,
    subscribe: () => () => undefined,
    emit: () => Promise.resolve({ ok: true } as never),
    send: () => undefined,
    openConversation: () => undefined,
    closeConversation: () => undefined,
  };
}

export function createFakeRealtime(status: RealtimeStatus = 'connected') {
  const listeners = new Map<RealtimeEventName, Set<Listener>>();
  const emit = vi.fn((_event: string, _payload: unknown, _options?: { timeoutMs?: number }) =>
    Promise.resolve({ ok: true }),
  );
  const send = vi.fn<RealtimeValue['send']>();
  const openConversation = vi.fn<RealtimeValue['openConversation']>();
  const closeConversation = vi.fn<RealtimeValue['closeConversation']>();

  const value: RealtimeValue = {
    status,
    subscribe: (event, handler) => {
      const listener: Listener = (payload) =>
        handler(payload as RealtimeEventPayload<typeof event>);
      const set = listeners.get(event) ?? new Set<Listener>();
      set.add(listener);
      listeners.set(event, set);
      return () => {
        set.delete(listener);
      };
    },
    emit: emit as unknown as RealtimeValue['emit'],
    send,
    openConversation,
    closeConversation,
  };

  function emitEvent<E extends RealtimeEventName>(event: E, payload: RealtimeEventPayload<E>) {
    act(() => {
      listeners.get(event)?.forEach((listener) => listener(payload));
    });
  }

  function emitDocumentStatus(update: DocumentStatusUpdate) {
    emitEvent('document:status', update);
  }

  return {
    value,
    emitEvent,
    emitDocumentStatus,
    emit,
    send,
    openConversation,
    closeConversation,
  };
}
