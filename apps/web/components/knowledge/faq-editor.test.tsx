import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import type { FaqEntry } from '@/lib/api/faq';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { FaqEditor } from './faq-editor';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), POST: vi.fn(), PATCH: vi.fn(), DELETE: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;

function buildEntry(id: string, overrides: Partial<FaqEntry> = {}): FaqEntry {
  return {
    id,
    question: `Question ${id}`,
    answer: `Answer ${id}`,
    position: 1,
    createdAt: '2026-03-04T12:00:00.000Z',
    updatedAt: '2026-03-04T12:00:00.000Z',
    ...overrides,
  };
}

function mockApi(
  role: 'owner' | 'admin' | 'agent',
  respond: (cursor: string | undefined) => Promise<unknown> | unknown,
) {
  get.mockImplementation(
    async (path: string, options?: { params?: { query?: { cursor?: string } } }) => {
      if (path === '/api/me') {
        return apiData(buildMe([buildMembership(role)]));
      }
      return respond(options?.params?.query?.cursor);
    },
  );
}

function listCalls() {
  return get.mock.calls.filter(([path]) => path === '/api/orgs/{orgId}/faq');
}

function renderEditor() {
  return renderInSession(<FaqEditor organization={buildMembership('owner').organization} />);
}

describe('FaqEditor list', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
  });

  it('RF-DOC-04 lists the pairs in the order the API returns them', async () => {
    mockApi('owner', () =>
      apiData({
        items: [buildEntry('a', { position: 1 }), buildEntry('b', { position: 2 })],
        nextCursor: null,
      }),
    );
    renderEditor();

    const items = within(await screen.findByRole('list', { name: 'FAQ pairs' })).getAllByRole(
      'listitem',
    );

    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Question a');
    expect(items[0]).toHaveTextContent('Answer a');
    expect(items[1]).toHaveTextContent('Question b');
  });

  it('RF-UI-02 load more appends the next page and hides itself on the last one', async () => {
    mockApi('owner', (cursor) =>
      cursor
        ? apiData({ items: [buildEntry('b', { position: 2 })], nextCursor: null })
        : apiData({ items: [buildEntry('a')], nextCursor: 'cursor-1' }),
    );
    renderEditor();

    fireEvent.click(await screen.findByRole('button', { name: 'Load more' }));

    expect(await screen.findByText('Question b')).toBeInTheDocument();
    expect(screen.getByText('Question a')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
    expect(listCalls()[1]?.[1]).toMatchObject({ params: { query: { cursor: 'cursor-1' } } });
  });

  it('RF-UI-02 the empty state invites writers to add pairs and explains it to agents', async () => {
    mockApi('owner', () => apiData({ items: [], nextCursor: null }));
    const { unmount } = renderEditor();

    expect(
      await screen.findByText('Add common questions with their answers', { exact: false }),
    ).toBeInTheDocument();
    unmount();

    get.mockReset();
    localStorage.clear();
    mockApi('agent', () => apiData({ items: [], nextCursor: null }));
    renderEditor();

    expect(
      await screen.findByText('FAQ pairs added by owners and admins will appear here.'),
    ).toBeInTheDocument();
  });

  it('RF-UI-03 shows a loading skeleton and then an error with retry', async () => {
    let attempts = 0;
    mockApi('owner', () => {
      attempts += 1;
      return attempts === 1
        ? apiFailure(500, 'INTERNAL_ERROR')
        : apiData({ items: [buildEntry('a')], nextCursor: null });
    });
    renderEditor();

    expect(screen.getByRole('status')).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Question a')).toBeInTheDocument();
    await waitFor(() => expect(listCalls()).toHaveLength(2));
  });
});
