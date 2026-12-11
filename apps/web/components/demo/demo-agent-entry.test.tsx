import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { apiClient } from '@/lib/api/client';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { DemoAgentEntry } from './demo-agent-entry';

const push = vi.fn();

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return { ...navigationMock, useRouter: () => ({ push }) };
});

vi.mock('@/lib/api/client', () => ({ apiClient: { POST: vi.fn(), PATCH: vi.fn() } }));

const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;
const patch = vi.mocked(apiClient.PATCH) as unknown as ReturnType<typeof vi.fn>;

function demoResponse(locale: 'en' | 'pt' = 'en') {
  return {
    data: { user: { id: 'u1', name: 'Demo', email: 'demo@example.com', locale, theme: 'system' } },
    response: new Response(null, { status: 200 }),
  };
}

function failure(status: number, code: string, details: Record<string, unknown> = {}) {
  return { error: { code, details }, response: new Response(null, { status }) };
}

function renderEntry(locale: 'en' | 'pt' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : pt}>
      <DemoAgentEntry />
    </NextIntlClientProvider>,
  );
}

describe('DemoAgentEntry', () => {
  beforeEach(() => {
    post.mockReset();
    push.mockReset();
    patch.mockReset();
    patch.mockResolvedValue({ data: {}, response: new Response(null, { status: 200 }) });
  });

  it('RF-UI-06 Enter as demo agent signs in and opens the inbox', async () => {
    post.mockResolvedValue(demoResponse('en'));
    renderEntry();

    fireEvent.click(screen.getByRole('button', { name: 'Enter as demo agent' }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/app/inbox'));
    expect(post).toHaveBeenCalledWith('/api/auth/demo');
    expect(patch).not.toHaveBeenCalled();
  });

  it('RF-UI-06 the demo sign-in follows the page language', async () => {
    post.mockResolvedValue(demoResponse('en'));
    renderEntry('pt');

    fireEvent.click(screen.getByRole('button', { name: 'Entrar como atendente da demo' }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/app/inbox'));
    expect(patch).toHaveBeenCalledWith('/api/me', { body: { locale: 'pt' } });
  });

  it('RF-UI-06 NOT_FOUND says the demo is not available right now', async () => {
    post.mockResolvedValue(failure(404, 'NOT_FOUND'));
    renderEntry();

    fireEvent.click(screen.getByRole('button', { name: 'Enter as demo agent' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The demo is not available right now',
    );
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Enter as demo agent' })).toBeEnabled();
  });

  it('RF-UI-06 RATE_LIMITED shows the retry time', async () => {
    post.mockResolvedValue(failure(429, 'RATE_LIMITED', { retryAfterSeconds: 600 }));
    renderEntry();

    fireEvent.click(screen.getByRole('button', { name: 'Enter as demo agent' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many attempts. Try again in 10 minutes.',
    );
    expect(push).not.toHaveBeenCalled();
  });

  it('RF-UI-06 DEMO_READ_ONLY maps to its message', async () => {
    post.mockResolvedValue(failure(403, 'DEMO_READ_ONLY'));
    renderEntry();

    fireEvent.click(screen.getByRole('button', { name: 'Enter as demo agent' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(en.Errors.DEMO_READ_ONLY);
  });
});
