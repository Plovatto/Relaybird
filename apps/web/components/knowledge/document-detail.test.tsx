import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import type { DocumentChunk, DocumentDetail } from '@/lib/api/documents';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { DocumentDetailPage } from './document-detail';
import { DocumentList } from './document-list';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), PATCH: vi.fn() },
}));

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const patch = vi.mocked(apiClient.PATCH) as unknown as ReturnType<typeof vi.fn>;

function buildDocument(overrides: Partial<DocumentDetail> = {}): DocumentDetail {
  return {
    id: 'doc-1',
    title: 'Delivery policy',
    sourceType: 'pdf',
    sourceUrl: null,
    sizeBytes: 5 * 1024 * 1024,
    status: 'ready',
    progress: 100,
    errorCode: null,
    chunkCount: 2,
    citationCount: 0,
    isActive: true,
    version: 1,
    createdAt: '2026-03-04T12:00:00.000Z',
    createdBy: { id: 'user-1', name: 'Ana Souza' },
    ...overrides,
  };
}

function buildChunk(position: number): DocumentChunk {
  return {
    id: `chunk-${position}`,
    position,
    content: `Content of chunk ${position}`,
    tokenCount: 40 + position,
  };
}

type MockOptions = Readonly<{
  role?: 'owner' | 'agent';
  document?: DocumentDetail;
  chunkPages?: ReadonlyArray<ReadonlyArray<DocumentChunk>>;
  documentError?: ReturnType<typeof apiFailure>;
}>;

function mockApi({
  role = 'owner',
  document = buildDocument(),
  chunkPages = [[buildChunk(1), buildChunk(2)]],
  documentError,
}: MockOptions = {}) {
  get.mockImplementation(
    async (path: string, options?: { params?: { query?: { cursor?: string } } }) => {
      if (path === '/api/me') {
        return apiData(buildMe([buildMembership(role)]));
      }
      if (path === '/api/orgs/{orgId}/documents/{id}') {
        return documentError ?? apiData(document);
      }
      if (path === '/api/orgs/{orgId}/documents/{id}/chunks') {
        const index = Number(options?.params?.query?.cursor ?? 0);
        const items = chunkPages[index] ?? [];
        return apiData({
          items,
          nextCursor: index + 1 < chunkPages.length ? String(index + 1) : null,
        });
      }
      return apiData({ items: [document], nextCursor: null });
    },
  );
}

function renderDetail() {
  return renderInSession(<DocumentDetailPage documentId="doc-1" />);
}

describe('DocumentDetailPage', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    patch.mockReset();
  });

  it('RF-DOC-13 renders the metadata and the chunks of a document', async () => {
    mockApi({
      document: buildDocument({ sourceType: 'url', sourceUrl: 'https://example.com/faq' }),
    });
    renderDetail();

    expect(await screen.findByRole('heading', { name: 'Delivery policy', level: 1 })).toBeVisible();
    expect(screen.getByText('Web page')).toBeInTheDocument();
    expect(screen.getByText('5 MB')).toBeInTheDocument();
    expect(screen.getByText('Ready')).toBeInTheDocument();
    expect(screen.getByText('Mar 4, 2026')).toBeInTheDocument();
    expect(screen.getByText('Ana Souza')).toBeInTheDocument();
    expect(screen.getByText('https://example.com/faq')).toBeInTheDocument();
    const chunks = await screen.findAllByRole('listitem');
    expect(chunks).toHaveLength(2);
    expect(within(chunks[0] as HTMLElement).getByText('Chunk 1')).toBeInTheDocument();
    expect(within(chunks[0] as HTMLElement).getByText('41 tokens')).toBeInTheDocument();
    expect(within(chunks[0] as HTMLElement).getByText('Content of chunk 1')).toBeInTheDocument();
  });

  it.each([
    [0, 'Not cited yet'],
    [1, 'Cited once'],
    [5, 'Cited 5 times'],
  ])('RF-DOC-13 the detail shows %i citations as "%s"', async (citationCount, label) => {
    mockApi({ document: buildDocument({ citationCount }) });
    renderDetail();

    expect(await screen.findByText('Citations')).toBeInTheDocument();
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('RF-DOC-13 loads more chunks on demand', async () => {
    mockApi({ chunkPages: [[buildChunk(1)], [buildChunk(2)]] });
    renderDetail();

    fireEvent.click(await screen.findByRole('button', { name: 'Load more' }));

    expect(await screen.findByText('Content of chunk 2')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
  });

  it('RF-DOC-13 renaming saves the title and updates the list and the detail', async () => {
    mockApi();
    patch.mockResolvedValue(apiData(buildDocument({ title: 'Shipping policy' })));
    const organization = buildMembership('owner').organization;
    renderInSession(
      <>
        <DocumentDetailPage documentId="doc-1" />
        <DocumentList organization={organization} />
      </>,
    );

    const field = await screen.findByRole('textbox', { name: 'Title' });
    fireEvent.change(field, { target: { value: 'Shipping policy' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save title' }));

    await waitFor(() =>
      expect(patch).toHaveBeenCalledWith('/api/orgs/{orgId}/documents/{id}', {
        params: { path: { orgId: organization.id, id: 'doc-1' } },
        body: { title: 'Shipping policy' },
      }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Shipping policy', level: 1 }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Shipping policy' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Delivery policy' })).not.toBeInTheDocument();
  });

  it('RF-DOC-13 an empty title is rejected before calling the API', async () => {
    mockApi();
    renderDetail();

    fireEvent.change(await screen.findByRole('textbox', { name: 'Title' }), {
      target: { value: '   ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save title' }));

    expect(await screen.findByText('This field is required.')).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();
  });

  it('RF-DOC-11 toggling active calls PATCH and shows the inactive badge', async () => {
    mockApi();
    patch.mockResolvedValue(apiData(buildDocument({ isActive: false })));
    renderDetail();

    const toggle = await screen.findByRole('switch', { name: 'Use in answers' });
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);

    await waitFor(() =>
      expect(patch).toHaveBeenCalledWith('/api/orgs/{orgId}/documents/{id}', {
        params: { path: { orgId: buildMembership('owner').organization.id, id: 'doc-1' } },
        body: { isActive: false },
      }),
    );
    expect(await screen.findByText('Inactive')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Use in answers' })).not.toBeChecked();
  });

  it('RF-DOC-11 shows the error code message when the toggle fails', async () => {
    mockApi();
    patch.mockResolvedValue(apiFailure(403, 'FORBIDDEN'));
    renderDetail();

    fireEvent.click(await screen.findByRole('switch', { name: 'Use in answers' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Use in answers' })).toBeChecked();
  });

  it('RF-DOC-11 hides the switch and the rename form from agents', async () => {
    mockApi({ role: 'agent' });
    renderDetail();

    expect(await screen.findByRole('heading', { name: 'Delivery policy', level: 1 })).toBeVisible();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Title' })).not.toBeInTheDocument();
    expect(await screen.findByText('Content of chunk 1')).toBeInTheDocument();
  });

  it('RF-DOC-13 shows the previous version note only for a failed document with a live version', async () => {
    mockApi({
      document: buildDocument({ status: 'failed', errorCode: 'PROCESSING_FAILED', version: 2 }),
    });
    renderDetail();

    expect(await screen.findByRole('note')).toHaveTextContent(
      'The previous version of this document is still in use by the assistant.',
    );
  });

  it('RF-DOC-13 omits the previous version note when the document is not failed or has no version', async () => {
    mockApi({
      document: buildDocument({ status: 'failed', errorCode: 'PROCESSING_FAILED', version: 0 }),
    });
    renderDetail();

    expect(await screen.findByRole('heading', { name: 'Delivery policy', level: 1 })).toBeVisible();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('RF-DOC-13 shows a not found state with a link back', async () => {
    mockApi({ documentError: apiFailure(404, 'NOT_FOUND') });
    renderDetail();

    expect(await screen.findByText('Document not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the knowledge base' })).toHaveAttribute(
      'href',
      '/en/app/knowledge',
    );
  });

  it('RF-DOC-13 shows an error state with retry for other failures', async () => {
    mockApi({ documentError: apiFailure(500, 'INTERNAL_ERROR') });
    renderDetail();

    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
