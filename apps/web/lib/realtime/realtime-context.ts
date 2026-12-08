import { createContext } from 'react';
import type { RealtimeEventName, RealtimeEventPayload } from './events';

export type RealtimeStatus = 'connecting' | 'connected' | 'disconnected';

export type RealtimeHandler<E extends RealtimeEventName> = (
  payload: RealtimeEventPayload<E>,
) => void;

export type RealtimeValue = Readonly<{
  status: RealtimeStatus;
  subscribe: <E extends RealtimeEventName>(event: E, handler: RealtimeHandler<E>) => () => void;
}>;

export const RealtimeContext = createContext<RealtimeValue | undefined>(undefined);
