import { act } from '@testing-library/react';
import type { DocumentStatusUpdate } from '@/lib/api/documents';
import type { RealtimeEventPayload } from '@/lib/realtime/events';
import type { RealtimeStatus, RealtimeValue } from '@/lib/realtime/realtime-context';

type Listener = (payload: unknown) => void;

export function createFakeRealtime(status: RealtimeStatus = 'connected') {
  const listeners = new Set<Listener>();

  const value: RealtimeValue = {
    status,
    subscribe: (event, handler) => {
      const listener: Listener = (payload) =>
        handler(payload as RealtimeEventPayload<typeof event>);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };

  function emitDocumentStatus(update: DocumentStatusUpdate) {
    act(() => {
      listeners.forEach((listener) => listener(update));
    });
  }

  return { value, emitDocumentStatus };
}
