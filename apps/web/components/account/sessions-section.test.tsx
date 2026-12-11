import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { SessionsSection } from './sessions-section';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), DELETE: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const del = vi.mocked(apiClient.DELETE) as unknown as ReturnType<typeof vi.fn>;

const CHROME_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const SAFARI_IOS =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

const CURRENT = {
  id: '11111111-1111-4111-8111-111111111111',
  userAgent: CHROME_WINDOWS,
  ip: '203.0.113.5',
  createdAt: '2026-05-01T10:00:00.000Z',
  lastUsedAt: '2026-05-02T10:00:00.000Z',
  current: true,
};
const OTHER = {
  id: '22222222-2222-4222-8222-222222222222',
  userAgent: SAFARI_IOS,
  ip: null,
  createdAt: '2026-04-01T10:00:00.000Z',
  lastUsedAt: '2026-04-02T10:00:00.000Z',
  current: false,
};

function mockList(items: unknown[]) {
  get.mockImplementation(async (path: string) =>
    path === '/api/me/sessions' ? apiData({ items, nextCursor: null }) : apiData(buildMe()),
  );
}

describe('SessionsSection', () => {
  beforeEach(() => {
    get.mockReset();
    del.mockReset();
  });

  it('RF-UI-03 shows a loading state while the list loads', async () => {
    get.mockImplementation((path: string) =>
      path === '/api/me/sessions'
        ? new Promise(() => undefined)
        : Promise.resolve(apiData(buildMe())),
    );
    renderInSession(<SessionsSection />);

    expect(await screen.findByRole('heading', { name: 'Sessions' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Loading');
  });

  it('RF-UI-03 shows an error state with retry when the list fails', async () => {
    get.mockImplementation(async (path: string) =>
      path === '/api/me/sessions' ? apiFailure(500, 'INTERNAL') : apiData(buildMe()),
    );
    renderInSession(<SessionsSection />);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('RF-UI-03 shows an empty state when there are no sessions', async () => {
    mockList([]);
    renderInSession(<SessionsSection />);

    expect(await screen.findByText('No active sessions.')).toBeInTheDocument();
  });

  it('RF-AUTH-05 labels each session by browser and system and marks this device', async () => {
    mockList([CURRENT, OTHER]);
    renderInSession(<SessionsSection />);

    expect(await screen.findByText('Chrome on Windows')).toBeInTheDocument();
    expect(screen.getByText('Safari on iOS')).toBeInTheDocument();
    expect(screen.getByText('This device')).toBeInTheDocument();
    expect(screen.getByText(/IP 203\.0\.113\.5 \(approximate\)/)).toBeInTheDocument();
    expect(screen.getByText(/IP unknown/)).toBeInTheDocument();
  });

  it('RF-UI-03 keeps the session label in its own element so a page translator cannot detach it', async () => {
    mockList([CURRENT]);
    renderInSession(<SessionsSection />);

    const heading = (await screen.findByText('Chrome on Windows')).closest('p');

    const bareText = Array.from(heading?.childNodes ?? []).filter(
      (child) => child.nodeType === Node.TEXT_NODE && (child.textContent ?? '').trim() !== '',
    );
    expect(bareText).toHaveLength(0);
  });

  it('RF-AUTH-05 the current session cannot be ended from the list', async () => {
    mockList([CURRENT, OTHER]);
    renderInSession(<SessionsSection />);

    await screen.findByText('Chrome on Windows');

    expect(screen.getAllByRole('button', { name: /^End session on/ })).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: 'End session on Safari on iOS' }),
    ).toBeInTheDocument();
  });

  it('RF-AUTH-05 ending a session removes it from the list', async () => {
    let items = [CURRENT, OTHER];
    get.mockImplementation(async (path: string) =>
      path === '/api/me/sessions' ? apiData({ items, nextCursor: null }) : apiData(buildMe()),
    );
    del.mockImplementation(async () => {
      items = [CURRENT];
      return { response: new Response(null, { status: 204 }) };
    });
    renderInSession(<SessionsSection />);

    fireEvent.click(await screen.findByRole('button', { name: 'End session on Safari on iOS' }));
    const dialog = await screen.findByRole('dialog', { name: 'End this session?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'End session' }));

    await waitFor(() => expect(screen.queryByText('Safari on iOS')).not.toBeInTheDocument());
    expect(del).toHaveBeenCalledWith('/api/me/sessions/{id}', {
      params: { path: { id: OTHER.id } },
    });
  });

  it('RF-AUTH-05 ending all other sessions asks for confirmation first', async () => {
    mockList([CURRENT, OTHER]);
    del.mockResolvedValue({ response: new Response(null, { status: 204 }) });
    renderInSession(<SessionsSection />);

    fireEvent.click(await screen.findByRole('button', { name: 'End all other sessions' }));
    expect(del).not.toHaveBeenCalled();
    const dialog = await screen.findByRole('dialog', { name: 'End all other sessions?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'End all other sessions' }));

    await waitFor(() => expect(del).toHaveBeenCalledWith('/api/me/sessions'));
  });

  it('RF-AUTH-05 hides the end-all button when only this device is signed in', async () => {
    mockList([CURRENT]);
    renderInSession(<SessionsSection />);

    await screen.findByText('Chrome on Windows');

    expect(
      screen.queryByRole('button', { name: 'End all other sessions' }),
    ).not.toBeInTheDocument();
  });

  it('RF-UI-06 session revoke buttons are hidden for the demo user', async () => {
    get.mockImplementation(async (path: string) =>
      path === '/api/me/sessions'
        ? apiData({ items: [CURRENT, OTHER], nextCursor: null })
        : apiData(buildMe([buildMembership('agent', 'org-demo', 'Fernwood', true)], true)),
    );
    renderInSession(<SessionsSection />);

    expect(await screen.findByText('This device')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /End/ })).not.toBeInTheDocument();
  });
});
