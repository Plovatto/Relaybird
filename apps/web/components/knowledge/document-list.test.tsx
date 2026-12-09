import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import { type DocumentSummary, PENDING_POLL_INTERVAL_MS } from '@/lib/api/documents';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { createFakeRealtime } from '@/test-utils/fake-realtime';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { DocumentList } from './document-list';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn() },
}));

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;

function buildDocument(id: string, overrides: Partial<DocumentSummary> = {}): DocumentSummary {
  return {
    id,
    title: `Document ${id}`,
    sourceType: 'pdf',
    sourceUrl: null,
    sizeBytes: 2048,
    status: 'ready',
    progress: 100,
    errorCode: null,
    chunkCount: 12,
    citationCount: 0,
    isActive: true,
    version: 1,
    createdAt: '2026-03-04T12:00:00.000Z',
    createdBy: { id: 'user-1', name: 'Ana Souza' },
    ...overrides,
  };
}

type ListQuery = Readonly<{ cursor?: string; q?: string }>;

function mockApi(
  role: 'owner' | 'agent',
  respond: (query: ListQuery) => Promise<unknown> | unknown,
) {
  get.mockImplementation(async (path: string, options?: { params?: { query?: ListQuery } }) => {
    if (path === '/api/me') {
      return apiData(buildMe([buildMembership(role)]));
    }
    return respond(options?.params?.query ?? {});
  });
}

function listCalls() {
  return get.mock.calls.filter(([path]) => path === '/api/orgs/{orgId}/documents');
}

function renderList(options?: Parameters<typeof renderInSession>[1]) {
  const organization = buildMembership('owner').organization;
  return renderInSession(<DocumentList organization={organization} />, options);
}

describe('DocumentList', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
  });

  it('RF-DOC-13 renders every column of a document row', async () => {
    mockApi('owner', () =>
      apiData({
        items: [buildDocument('a', { title: 'Delivery policy', sizeBytes: 5 * 1024 * 1024 })],
        nextCursor: null,
      }),
    );
    renderList();

    const row = await screen.findByRole('row', { name: /Delivery policy/ });

    expect(within(row).getByRole('link', { name: 'Delivery policy' })).toHaveAttribute(
      'href',
      '/en/app/knowledge/a',
    );
    expect(within(row).getByText('PDF')).toBeInTheDocument();
    expect(within(row).getByText('5 MB')).toBeInTheDocument();
    expect(within(row).getByText('Ready')).toBeInTheDocument();
    expect(within(row).getByText('12')).toBeInTheDocument();
    expect(within(row).getByText('Mar 4, 2026')).toBeInTheDocument();
    expect(within(row).getByText('Ana Souza')).toBeInTheDocument();
  });

  it('RF-DOC-13 the list shows the citation count in a numeric column', async () => {
    mockApi('owner', () =>
      apiData({
        items: [
          buildDocument('a', { title: 'Cited never', citationCount: 0 }),
          buildDocument('b', { title: 'Cited once', citationCount: 1 }),
          buildDocument('c', { title: 'Cited often', citationCount: 1234 }),
        ],
        nextCursor: null,
      }),
    );
    renderList();

    const never = await screen.findByRole('row', { name: /Cited never/ });
    const once = screen.getByRole('row', { name: /Cited once/ });
    const often = screen.getByRole('row', { name: /Cited often/ });

    expect(screen.getByRole('columnheader', { name: 'Citations' })).toHaveClass('text-right');
    expect(within(never).getByText('Not cited yet')).toHaveClass('text-right', 'tabular-nums');
    expect(within(once).getByText('Cited once')).toBeInTheDocument();
    expect(within(often).getByText('Cited 1,234 times')).toBeInTheDocument();
  });

  it('RF-DOC-14 shows progress while processing and the translated failure code', async () => {
    mockApi('owner', () =>
      apiData({
        items: [
          buildDocument('p', { title: 'Processing doc', status: 'processing', progress: 40 }),
          buildDocument('f', {
            title: 'Failed doc',
            status: 'failed',
            errorCode: 'DOCUMENT_ENCRYPTED',
          }),
        ],
        nextCursor: null,
      }),
    );
    renderList();

    const processing = await screen.findByRole('row', { name: /Processing doc/ });
    const failed = screen.getByRole('row', { name: /Failed doc/ });

    expect(within(processing).getByText('Processing')).toBeInTheDocument();
    expect(within(processing).getByText('40%')).toBeInTheDocument();
    expect(within(failed).getByText('Failed')).toBeInTheDocument();
    expect(within(failed).getByText('This document is password protected.')).toBeInTheDocument();
  });

  it('RF-DOC-13 shows Ex-member when the uploader no longer belongs to the organization', async () => {
    mockApi('owner', () =>
      apiData({ items: [buildDocument('a', { createdBy: null })], nextCursor: null }),
    );
    renderList();

    expect(await screen.findByText('Ex-member')).toBeInTheDocument();
  });

  it('RF-DOC-11 marks inactive documents', async () => {
    mockApi('owner', () =>
      apiData({ items: [buildDocument('a', { isActive: false })], nextCursor: null }),
    );
    renderList();

    expect(await screen.findByText('Inactive')).toBeInTheDocument();
  });

  it('RF-DOC-13 searching sends the title term after the debounce and starts from the first page', async () => {
    mockApi('owner', (query) =>
      apiData({
        items: [buildDocument(query.q ? 'match' : 'first')],
        nextCursor: query.q ? null : 'cursor-1',
      }),
    );
    renderList();
    await screen.findByText('Document first');

    fireEvent.change(screen.getByLabelText('Search documents'), { target: { value: 'deliv' } });

    expect(await screen.findByText('Document match')).toBeInTheDocument();
    const lastQuery = listCalls().at(-1)?.[1] as { params: { query: ListQuery } };
    expect(lastQuery.params.query.q).toBe('deliv');
    expect(lastQuery.params.query.cursor).toBeUndefined();
    expect(screen.queryByText('Document first')).not.toBeInTheDocument();
  });

  it('RF-DOC-13 typing quickly sends a single request for the final term', async () => {
    mockApi('owner', () => apiData({ items: [buildDocument('a')], nextCursor: null }));
    renderList();
    await screen.findByText('Document a');
    const initialCalls = listCalls().length;

    const input = screen.getByLabelText('Search documents');
    fireEvent.change(input, { target: { value: 'd' } });
    fireEvent.change(input, { target: { value: 'de' } });
    fireEvent.change(input, { target: { value: 'del' } });

    await waitFor(() => expect(listCalls().length).toBe(initialCalls + 1));
    const lastQuery = listCalls().at(-1)?.[1] as { params: { query: ListQuery } };
    expect(lastQuery.params.query.q).toBe('del');
  });

  it('RF-DOC-13 Load more appends the next page and disappears on the last one', async () => {
    mockApi('owner', (query) =>
      query.cursor
        ? apiData({ items: [buildDocument('second')], nextCursor: null })
        : apiData({ items: [buildDocument('first')], nextCursor: 'cursor-1' }),
    );
    renderList();
    await screen.findByText('Document first');

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));

    expect(await screen.findByText('Document second')).toBeInTheDocument();
    expect(screen.getByText('Document first')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
    const lastQuery = listCalls().at(-1)?.[1] as { params: { query: ListQuery } };
    expect(lastQuery.params.query.cursor).toBe('cursor-1');
  });

  it('RF-UI-02 the empty state tells writers to add documents', async () => {
    mockApi('owner', () => apiData({ items: [], nextCursor: null }));
    renderList();

    expect(await screen.findByText('No documents yet')).toBeInTheDocument();
    expect(
      screen.getByText('Add documents so the assistant can answer from your content.'),
    ).toBeInTheDocument();
  });

  it('RF-UI-02 the empty state explains to agents who adds documents', async () => {
    mockApi('agent', () => apiData({ items: [], nextCursor: null }));
    renderList();

    expect(
      await screen.findByText('Documents added by owners and admins will appear here.'),
    ).toBeInTheDocument();
  });

  it('RF-UI-02 an empty search offers a no-results state', async () => {
    mockApi('owner', (query) =>
      apiData({ items: query.q ? [] : [buildDocument('a')], nextCursor: null }),
    );
    renderList();
    await screen.findByText('Document a');

    fireEvent.change(screen.getByLabelText('Search documents'), { target: { value: 'zzz' } });

    expect(await screen.findByText('No documents found')).toBeInTheDocument();
  });

  describe('polling pending documents', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    async function countPolls(
      status: 'connected' | 'disconnected',
      documentStatus: 'queued' | 'ready',
    ) {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      mockApi('owner', () =>
        apiData({
          items: [buildDocument('a', { status: documentStatus, progress: 0 })],
          nextCursor: null,
        }),
      );
      renderList({ realtime: createFakeRealtime(status).value });
      await screen.findByText('Document a');
      const before = listCalls().length;

      await vi.advanceTimersByTimeAsync(PENDING_POLL_INTERVAL_MS * 2);

      return listCalls().length - before;
    }

    it('RF-DOC-07 refetches the list while disconnected and a document is pending', async () => {
      expect(await countPolls('disconnected', 'queued')).toBeGreaterThan(0);
    });

    it('RF-DOC-07 does not poll while the socket is connected', async () => {
      expect(await countPolls('connected', 'queued')).toBe(0);
    });

    it('RF-DOC-07 does not poll while disconnected when every document is settled', async () => {
      expect(await countPolls('disconnected', 'ready')).toBe(0);
    });
  });

  it('RF-UI-03 shows a loading skeleton and then an error with retry', async () => {
    let calls = 0;
    mockApi('owner', () => {
      calls += 1;
      return calls === 1
        ? apiFailure(500, 'INTERNAL_ERROR')
        : apiData({ items: [buildDocument('a')], nextCursor: null });
    });
    renderList();

    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    const alert = await screen.findByRole('alert');
    fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Document a')).toBeInTheDocument();
  });
});
