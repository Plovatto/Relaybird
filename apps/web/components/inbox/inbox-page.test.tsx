import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import type { ConversationSummary } from '@/lib/api/conversations';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { createFakeRealtime } from '@/test-utils/fake-realtime';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { buildConversationUpsert } from '@/test-utils/staff-fixtures';
import { InboxPage } from './inbox-page';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn() },
}));

const navigation = vi.hoisted(() => ({
  params: {} as Record<string, string>,
  replace: vi.fn(),
  push: vi.fn(),
}));

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return {
    ...navigationMock,
    usePathname: () => '/app/inbox',
    useRouter: () => ({ push: navigation.push, replace: navigation.replace }),
  };
});

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(navigation.params),
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;

function conversation(overrides: Partial<ConversationSummary> = {}): ConversationSummary {
  return buildConversationUpsert(overrides);
}

type Lists = Partial<Record<'queue' | 'mine' | 'all' | 'closed', ConversationSummary[]>>;

let lists: Lists = {};
let counts = { queue: 1, mine: 0, all: 3, closed: 2 };

function mockApi(role: 'owner' | 'agent' = 'agent') {
  get.mockImplementation(
    async (path: string, options?: { params?: { query?: { tab?: string } } }) => {
      if (path === '/api/me') {
        return apiData(buildMe([buildMembership(role)]));
      }
      if (path === '/api/orgs/{orgId}/conversations/counts') {
        return apiData(counts);
      }
      const tab = (options?.params?.query?.tab ?? 'queue') as keyof Lists;
      return apiData({ items: lists[tab] ?? [], nextCursor: null });
    },
  );
}

function listCalls() {
  return get.mock.calls.filter(([path]) => path === '/api/orgs/{orgId}/conversations');
}

function countCalls() {
  return get.mock.calls.filter(([path]) => path === '/api/orgs/{orgId}/conversations/counts');
}

describe('InboxPage', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    navigation.params = {};
    navigation.replace.mockReset();
    navigation.push.mockReset();
    lists = {
      queue: [conversation({ id: 'q1', visitor: { id: 'v1', name: 'Ana', hasContact: true } })],
      all: [
        conversation({
          id: 'a1',
          status: 'ai',
          handoffAt: null,
          visitor: { id: 'v2', name: null, hasContact: false },
        }),
      ],
      closed: [conversation({ id: 'c1', status: 'closed', closedAt: '2026-12-10T10:30:00.000Z' })],
    };
    counts = { queue: 1, mine: 0, all: 3, closed: 2 };
  });

  it('RF-HUM-01 the four tabs show their conversations and counters', async () => {
    mockApi();
    renderInSession(<InboxPage />);

    expect(await screen.findByRole('tab', { name: 'Queue, 1 conversation' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Mine, 0 conversations' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'All, 3 conversations' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Closed, 2 conversations' })).toBeInTheDocument();
    expect(await screen.findByText('Ana')).toBeInTheDocument();
  });

  it('items show the preview, waiting time, language and the contact label', async () => {
    mockApi();
    renderInSession(<InboxPage />);

    const item = (await screen.findByText('Ana')).closest('button');

    expect(item).not.toBeNull();
    const scope = within(item as HTMLElement);
    expect(scope.getByText('Hello')).toBeInTheDocument();
    expect(scope.getByText('EN')).toBeInTheDocument();
    expect(scope.getByText('Contact details shared')).toBeInTheDocument();
    expect(scope.getByText(/ago$/)).toBeInTheDocument();
  });

  it('RF-HUM-01 an upsert moves a conversation between tabs and refetches the counters', async () => {
    mockApi();
    const realtime = createFakeRealtime();
    renderInSession(<InboxPage />, { realtime: realtime.value });
    await screen.findByText('Ana');
    const before = countCalls().length;

    realtime.emitEvent(
      'conversation:upsert',
      conversation({
        id: 'q1',
        status: 'assigned',
        assignee: { membershipId: 'mem-2', displayName: 'Caio' },
        change: 'assigned',
      }),
    );

    await waitFor(() => expect(screen.queryByText('Ana')).not.toBeInTheDocument());
    await waitFor(() => expect(countCalls().length).toBeGreaterThan(before));
  });

  it('an upsert with search active refetches the list', async () => {
    mockApi();
    navigation.params = { q: 'refund' };
    const realtime = createFakeRealtime();
    renderInSession(<InboxPage />, { realtime: realtime.value });
    await screen.findByText('Ana');
    const before = listCalls().length;

    realtime.emitEvent('conversation:upsert', conversation({ id: 'q2' }));

    await waitFor(() => expect(listCalls().length).toBeGreaterThan(before));
  });

  it('RF-HUM-10 search is debounced and kept in the URL', async () => {
    mockApi();
    renderInSession(<InboxPage />);
    await screen.findByText('Ana');

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search conversations' }), {
      target: { value: 'refund' },
    });

    expect(navigation.replace).not.toHaveBeenCalled();
    await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith('/app/inbox?q=refund'));
    expect(navigation.replace).toHaveBeenCalledTimes(1);
  });

  it('RF-HUM-10 the list is searched with the query from the URL', async () => {
    mockApi();
    navigation.params = { q: 'refund', tab: 'all' };
    renderInSession(<InboxPage />);

    await screen.findByText('Visitor');

    expect(listCalls().at(-1)?.[1]).toMatchObject({
      params: { query: { tab: 'all', q: 'refund' } },
    });
  });

  it('tab and selection survive a reload', async () => {
    mockApi();
    navigation.params = { tab: 'closed', c: 'c1' };
    renderInSession(<InboxPage />);

    expect(await screen.findByRole('tab', { name: /^Closed/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const item = (await screen.findByText('Hello')).closest('button');
    expect(item).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'Back to the list' })).toBeInTheDocument();
  });

  it('selecting a conversation and a tab update the URL', async () => {
    mockApi();
    renderInSession(<InboxPage />);

    fireEvent.click((await screen.findByText('Ana')).closest('button') as HTMLElement);
    expect(navigation.push).toHaveBeenLastCalledWith('/app/inbox?c=q1');

    fireEvent.click(screen.getByRole('tab', { name: /^All/ }));
    expect(navigation.replace).toHaveBeenLastCalledWith('/app/inbox?tab=all');
  });

  it('RF-UI-03 shows the skeleton, the empty state and the error with retry', async () => {
    mockApi();
    lists = {};
    navigation.params = { tab: 'mine' };
    const { unmount } = renderInSession(<InboxPage />);

    expect(await screen.findByRole('status')).toBeInTheDocument();
    expect(await screen.findByText('Nothing assigned to you')).toBeInTheDocument();
    unmount();

    get.mockImplementation(async (path: string) =>
      path === '/api/me'
        ? apiData(buildMe([buildMembership('agent')]))
        : apiFailure(500, 'INTERNAL_ERROR'),
    );
    renderInSession(<InboxPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(listCalls().length).toBeGreaterThan(1));
  });

  it('tablist keyboard navigation moves to the next and previous tab', async () => {
    mockApi();
    renderInSession(<InboxPage />);

    fireEvent.keyDown(await screen.findByRole('tab', { name: /^Queue/ }), { key: 'ArrowRight' });
    expect(navigation.replace).toHaveBeenLastCalledWith('/app/inbox?tab=mine');

    fireEvent.keyDown(screen.getByRole('tab', { name: /^Queue/ }), { key: 'ArrowLeft' });
    expect(navigation.replace).toHaveBeenLastCalledWith('/app/inbox?tab=closed');
  });
});
