import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { SessionGate } from '@/components/session/session-gate';
import en from '@/messages/en.json';

export function renderInSession(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <QueryClientProvider client={client}>
        <SessionGate>{ui}</SessionGate>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}
