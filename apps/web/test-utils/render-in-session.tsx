import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { SessionGate } from '@/components/session/session-gate';
import { RealtimeContext, type RealtimeValue } from '@/lib/realtime/realtime-context';
import en from '@/messages/en.json';
import { createNoopRealtimeValue } from './fake-realtime';

const connectedRealtime = createNoopRealtimeValue();

type RenderInSessionOptions = Readonly<{
  realtime?: RealtimeValue;
  client?: QueryClient;
}>;

export function renderInSession(
  ui: ReactNode,
  {
    realtime = connectedRealtime,
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  }: RenderInSessionOptions = {},
) {
  return {
    client,
    ...render(
      <NextIntlClientProvider locale="en" messages={en}>
        <QueryClientProvider client={client}>
          <RealtimeContext.Provider value={realtime}>
            <SessionGate>{ui}</SessionGate>
          </RealtimeContext.Provider>
        </QueryClientProvider>
      </NextIntlClientProvider>,
    ),
  };
}
