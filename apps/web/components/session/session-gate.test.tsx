import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { apiClient } from '@/lib/api/client';
import en from '@/messages/en.json';
import { setMockPathname } from '@/test-utils/navigation-mock';
import { buildMe } from '@/test-utils/me-fixture';
import { SessionGate } from './session-gate';
import { SessionQueryProvider } from './session-query-provider';

const replace = vi.fn();

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return { ...navigationMock, useRouter: () => ({ push: vi.fn(), replace }) };
});

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn(), POST: vi.fn() } }));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;

function renderGate() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <SessionQueryProvider>
        <SessionGate>
          <p>Protected content</p>
        </SessionGate>
      </SessionQueryProvider>
    </NextIntlClientProvider>,
  );
}

describe('SessionGate', () => {
  beforeEach(() => {
    replace.mockReset();
    get.mockReset();
    setMockPathname('/app/inbox');
  });

  it('RF-ORG-02 shows the skeleton while loading and then the children', async () => {
    get.mockResolvedValue({ data: buildMe(), response: new Response(null, { status: 200 }) });
    renderGate();

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
    expect(await screen.findByText('Protected content')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('RF-ORG-02 UNAUTHENTICATED redirects to login with the current path as next', async () => {
    get.mockResolvedValue({
      error: { code: 'UNAUTHENTICATED' },
      response: new Response(null, { status: 401 }),
    });
    renderGate();

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login?next=%2Fapp%2Finbox'));
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
  });

  it('RF-ORG-02 another 401 code does not send the user to login', async () => {
    get.mockResolvedValue({
      error: { code: 'INVALID_CREDENTIALS' },
      response: new Response(null, { status: 401 }),
    });
    renderGate();

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('shows the error state with a retry that loads the session', async () => {
    get.mockResolvedValueOnce({
      error: { code: 'FORBIDDEN' },
      response: new Response(null, { status: 403 }),
    });
    get.mockResolvedValue({ data: buildMe(), response: new Response(null, { status: 200 }) });
    renderGate();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You do not have permission to do this.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Protected content')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
});
