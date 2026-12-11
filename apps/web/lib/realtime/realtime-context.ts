import { createContext } from 'react';
import type {
  ClientEventAck,
  ClientEventName,
  ClientEventPayload,
  ClientSendName,
  ClientSendPayload,
  RealtimeEventName,
  RealtimeEventPayload,
} from './events';

export type RealtimeStatus = 'connecting' | 'connected' | 'disconnected';

export type RealtimeHandler<E extends RealtimeEventName> = (
  payload: RealtimeEventPayload<E>,
) => void;

export type RealtimeValue = Readonly<{
  status: RealtimeStatus;
  subscribe: <E extends RealtimeEventName>(event: E, handler: RealtimeHandler<E>) => () => void;
  emit: <E extends Exclude<ClientEventName, 'org:join'>>(
    event: E,
    payload: ClientEventPayload<E>,
    options?: Readonly<{ timeoutMs?: number }>,
  ) => Promise<ClientEventAck<E>>;
  send: <E extends ClientSendName>(event: E, payload: ClientSendPayload<E>) => void;
  openConversation: (conversationId: string) => void;
  closeConversation: (conversationId: string) => void;
}>;

export const RealtimeContext = createContext<RealtimeValue | undefined>(undefined);
