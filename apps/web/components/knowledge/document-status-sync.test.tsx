import { screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import type { DocumentDetail } from '@/lib/api/documents';
import { apiData } from '@/test-utils/api-result';
import { createFakeRealtime } from '@/test-utils/fake-realtime';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { DocumentDetailPage } from './document-detail';
import { DocumentList } from './document-list';
import { DocumentStatusSync } from './document-status-sync';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn() },
}));

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;

function buildDocument(overrides: Partial<DocumentDetail> = {}): DocumentDetail {
  return {
    id: 'doc-1',
    title: 'Delivery policy',
    sourceType: 'pdf',
    sourceUrl: null,
    sizeBytes: 2048,
    status: 'processing',
    progress: 40,
    errorCode: null,
    chunkCount: 0,
    citationCount: 0,
    isActive: true,
    version: 0,
    createdAt: '2026-03-04T12:00:00.000Z',
    createdBy: { id: 'user-1', name: 'Ana Souza' },
    ...overrides,
  };
}

let current = buildDocument();

function mockApi() {
  get.mockImplementation(async (path: string) => {
    if (path === '/api/me') {
      return apiData(buildMe([buildMembership('owner')]));
    }
    if (path === '/api/orgs/{orgId}/documents/{id}') {
      return apiData(current);
    }
    if (path === '/api/orgs/{orgId}/documents/{id}/chunks') {
      return apiData({ items: [], nextCursor: null });
    }
    if (path === '/api/orgs/{orgId}/documents/usage') {
      return apiData({
        documents: { used: 1, limit: 10 },
        storageBytes: { used: 2048, limit: 1024 * 1024 },
        chunks: { used: 0, limit: 100 },
      });
    }
    return apiData({ items: [current], nextCursor: null });
  });
}

function listCalls() {
  return get.mock.calls.filter(([path]) => path === '/api/orgs/{orgId}/documents');
}

function renderListWithSync() {
  const realtime = createFakeRealtime();
  const organization = buildMembership('owner').organization;
  renderInSession(
    <>
      <DocumentStatusSync />
      <DocumentList organization={organization} />
    </>,
    { realtime: realtime.value },
  );
  return realtime;
}

describe('DocumentStatusSync', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    current = buildDocument();
    mockApi();
  });

  it('RF-DOC-07 a ready event updates the row and announces it', async () => {
    const realtime = renderListWithSync();
    const row = await screen.findByRole('row', { name: /Delivery policy/ });
    expect(within(row).getByText('Processing')).toBeInTheDocument();

    current = buildDocument({ status: 'ready', progress: 100, chunkCount: 7, version: 1 });
    realtime.emitDocumentStatus({
      documentId: 'doc-1',
      status: 'ready',
      progress: 100,
      errorCode: null,
    });

    expect(await within(row).findByText('Ready')).toBeInTheDocument();
    expect(await within(row).findByText('7')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Delivery policy is ready.');
  });

  it('RF-DOC-14 a failed event shows the failure code and announces it', async () => {
    const realtime = renderListWithSync();
    const row = await screen.findByRole('row', { name: /Delivery policy/ });

    realtime.emitDocumentStatus({
      documentId: 'doc-1',
      status: 'failed',
      progress: 40,
      errorCode: 'DOCUMENT_ENCRYPTED',
    });

    expect(await within(row).findByText('Failed')).toBeInTheDocument();
    expect(within(row).getByText('This document is password protected.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Delivery policy failed to process.');
  });

  it('RF-DOC-07 a progress event updates the row without an announcement', async () => {
    const realtime = renderListWithSync();
    const row = await screen.findByRole('row', { name: /Delivery policy/ });

    realtime.emitDocumentStatus({
      documentId: 'doc-1',
      status: 'processing',
      progress: 70,
      errorCode: null,
    });

    expect(await within(row).findByText('70%')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('RF-DOC-07 an event for an unknown document refreshes the list', async () => {
    const realtime = renderListWithSync();
    await screen.findByRole('row', { name: /Delivery policy/ });
    const before = listCalls().length;

    realtime.emitDocumentStatus({
      documentId: 'doc-new',
      status: 'queued',
      progress: 0,
      errorCode: null,
    });

    await waitFor(() => expect(listCalls().length).toBeGreaterThan(before));
  });

  it('RF-DOC-07 an event updates the open document detail', async () => {
    const realtime = createFakeRealtime();
    renderInSession(
      <>
        <DocumentStatusSync />
        <DocumentDetailPage documentId="doc-1" />
      </>,
      { realtime: realtime.value },
    );
    expect(await screen.findByText('Processing')).toBeInTheDocument();

    realtime.emitDocumentStatus({
      documentId: 'doc-1',
      status: 'failed',
      progress: 40,
      errorCode: 'PROCESSING_FAILED',
    });

    expect(await screen.findByText('Failed')).toBeInTheDocument();
    expect(screen.getByText('Processing failed. Try again later.')).toBeInTheDocument();
  });
});
