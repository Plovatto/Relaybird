import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import type { DocumentDetail } from '@/lib/api/documents';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { DocumentDetailPage } from './document-detail';
import { DocumentList } from './document-list';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), POST: vi.fn(), PUT: vi.fn(), DELETE: vi.fn() },
}));

const push = vi.fn();

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return { ...navigationMock, useRouter: () => ({ push }) };
});

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;
const put = vi.mocked(apiClient.PUT) as unknown as ReturnType<typeof vi.fn>;
const del = vi.mocked(apiClient.DELETE) as unknown as ReturnType<typeof vi.fn>;

const organization = buildMembership('owner').organization;

function buildDocument(overrides: Partial<DocumentDetail> = {}): DocumentDetail {
  return {
    id: 'doc-1',
    title: 'Delivery policy',
    sourceType: 'pdf',
    sourceUrl: null,
    sizeBytes: 2048,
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

function mockApi(documents: DocumentDetail[], role: 'owner' | 'agent' = 'owner') {
  get.mockImplementation(
    async (path: string, options?: { params?: { path?: { id?: string } } }) => {
      if (path === '/api/me') {
        return apiData(buildMe([buildMembership(role)]));
      }
      if (path === '/api/orgs/{orgId}/documents/{id}') {
        const found = documents.find((item) => item.id === options?.params?.path?.id);
        return found ? apiData(found) : apiFailure(404, 'NOT_FOUND');
      }
      if (path === '/api/orgs/{orgId}/documents/{id}/chunks') {
        return apiData({ items: [], nextCursor: null });
      }
      return apiData({ items: documents, nextCursor: null });
    },
  );
}

function renderList() {
  return renderInSession(<DocumentList organization={organization} />);
}

function renderDetail(documentId = 'doc-1') {
  return renderInSession(<DocumentDetailPage documentId={documentId} />);
}

async function openMenu(title: string) {
  const button = await screen.findByRole('button', { name: `Actions for ${title}` });
  fireEvent.click(button);
  return button;
}

function chooseFile(name: string) {
  const input = screen.getByLabelText('Choose file');
  fireEvent.change(input, { target: { files: [new File(['content'], name)] } });
}

function uploadedFileName(call: unknown[] | undefined): string {
  const options = call?.[1] as { bodySerializer: () => FormData };
  const file = options.bodySerializer().get('file');
  return file instanceof File ? file.name : '';
}

describe('Document actions', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    post.mockReset();
    put.mockReset();
    del.mockReset();
    push.mockReset();
  });

  it('RF-UI-02 an agent sees no actions on the list or on the detail page', async () => {
    mockApi([buildDocument({ status: 'failed' })], 'agent');
    const list = renderList();

    expect(await screen.findByRole('link', { name: 'Delivery policy' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Actions for/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Actions' })).not.toBeInTheDocument();
    list.unmount();

    renderDetail();

    expect(
      await screen.findByRole('heading', { name: 'Delivery policy', level: 1 }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Actions for/ })).not.toBeInTheDocument();
  });

  it.each([
    ['failed', 'pdf', 'Reprocess'],
    ['failed', 'docx', 'Reprocess'],
    ['failed', 'url', 'Refresh'],
    ['failed', 'csv', 'Reprocess'],
    ['ready', 'url', 'Refresh'],
    ['ready', 'pdf', undefined],
    ['ready', 'csv', undefined],
    ['processing', 'url', undefined],
    ['queued', 'url', undefined],
    ['queued', 'pdf', undefined],
  ] as const)('RF-DOC-09 a %s %s document offers %s', async (status, sourceType, expectedLabel) => {
    mockApi([buildDocument({ status, sourceType })]);
    renderList();

    await openMenu('Delivery policy');

    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeInTheDocument();
    for (const label of ['Reprocess', 'Refresh']) {
      if (label === expectedLabel) {
        expect(screen.getByRole('menuitem', { name: label })).toBeInTheDocument();
      } else {
        expect(screen.queryByRole('menuitem', { name: label })).not.toBeInTheDocument();
      }
    }
  });

  it('RF-DOC-09 reprocessing posts the request and moves the row to queued', async () => {
    mockApi([buildDocument({ status: 'failed', errorCode: 'PROCESSING_FAILED' })]);
    post.mockResolvedValue(
      apiData(buildDocument({ status: 'queued', progress: 0, errorCode: null }), 202),
    );
    renderList();

    const button = await openMenu('Delivery policy');
    expect(screen.getByText('Processing failed. Try again later.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Reprocess' }));

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/api/orgs/{orgId}/documents/{id}/reprocess', {
        params: { path: { orgId: organization.id, id: 'doc-1' } },
      }),
    );
    expect(await screen.findByText('Queued')).toBeInTheDocument();
    expect(screen.queryByText('Processing failed. Try again later.')).not.toBeInTheDocument();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('RF-DOC-09 reprocessing from the detail page shows the queued status', async () => {
    mockApi([buildDocument({ status: 'failed', errorCode: 'PROCESSING_FAILED' })]);
    post.mockResolvedValue(apiData(buildDocument({ status: 'queued', progress: 0 }), 202));
    renderDetail();

    await openMenu('Delivery policy');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Reprocess' }));

    expect(await screen.findByText('Queued')).toBeInTheDocument();
    expect(screen.queryByText('Failed')).not.toBeInTheDocument();
  });

  it('RF-DOC-09 INVALID_TRANSITION is shown by code when reprocessing is refused', async () => {
    mockApi([buildDocument({ status: 'failed' })]);
    post.mockResolvedValue(apiFailure(400, 'INVALID_TRANSITION'));
    renderList();

    await openMenu('Delivery policy');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Reprocess' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This action is not allowed in the current state.',
    );
  });

  it('RF-DOC-09 the menu is operable from the keyboard and Escape returns focus to the button', async () => {
    mockApi([buildDocument({ status: 'failed' })]);
    renderList();

    const button = await screen.findByRole('button', { name: 'Actions for Delivery policy' });
    fireEvent.keyDown(button, { key: 'ArrowDown' });

    const menu = await screen.findByRole('menu', { name: 'Actions for Delivery policy' });
    expect(within(menu).getByRole('menuitem', { name: 'Reprocess' })).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(within(menu).getByRole('menuitem', { name: 'Replace file' })).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'End' });
    expect(within(menu).getByRole('menuitem', { name: 'Delete' })).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'Escape' });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('RF-DOC-12 the delete confirmation names the document and cancel returns focus to the button', async () => {
    mockApi([buildDocument()]);
    renderList();

    const button = await openMenu('Delivery policy');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));

    const dialog = screen.getByRole('dialog', { name: 'Delete document' });
    expect(dialog).toHaveTextContent('Delivery policy');
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
    expect(del).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Delivery policy' })).toBeInTheDocument();
  });

  it('RF-UI-03 Escape cancels the delete without calling the API', async () => {
    mockApi([buildDocument()]);
    renderList();

    const button = await openMenu('Delivery policy');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    fireEvent(
      screen.getByRole('dialog', { name: 'Delete document' }),
      new Event('cancel', { cancelable: true }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
    expect(del).not.toHaveBeenCalled();
  });

  it('RF-DOC-12 confirming the delete removes the document from the list', async () => {
    mockApi([buildDocument(), buildDocument({ id: 'doc-2', title: 'Return policy' })]);
    del.mockResolvedValue({ response: new Response(null, { status: 204 }) });
    renderList();

    await openMenu('Delivery policy');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Delete document' })).getByRole('button', {
        name: 'Delete document',
      }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Delivery policy' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('link', { name: 'Return policy' })).toBeInTheDocument();
    expect(del).toHaveBeenCalledWith('/api/orgs/{orgId}/documents/{id}', {
      params: { path: { orgId: organization.id, id: 'doc-1' } },
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('RF-DOC-12 deleting from the detail page returns to the list', async () => {
    mockApi([buildDocument()]);
    del.mockResolvedValue({ response: new Response(null, { status: 204 }) });
    renderDetail();

    await openMenu('Delivery policy');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Delete document' })).getByRole('button', {
        name: 'Delete document',
      }),
    );

    await waitFor(() => expect(push).toHaveBeenCalledWith('/app/knowledge'));
    expect(del).toHaveBeenCalledTimes(1);
  });

  it('RN-01 a document that no longer exists shows the error inside the delete dialog', async () => {
    mockApi([buildDocument()]);
    del.mockResolvedValue(apiFailure(404, 'NOT_FOUND'));
    renderDetail();

    await openMenu('Delivery policy');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete document' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete document' }));

    expect(await within(dialog).findByRole('alert')).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it.each([
    ['pdf', true],
    ['docx', true],
    ['txt', true],
    ['md', true],
    ['url', false],
    ['csv', false],
    ['faq', false],
  ] as const)('RF-DOC-10 a %s document offers replace file: %s', async (sourceType, offered) => {
    mockApi([buildDocument({ sourceType })]);
    renderList();

    await openMenu('Delivery policy');

    const item = screen.queryByRole('menuitem', { name: 'Replace file' });
    if (offered) {
      expect(item).toBeInTheDocument();
    } else {
      expect(item).not.toBeInTheDocument();
    }
  });

  it('RF-DOC-10 replacing sends PUT with one file and moves the row to queued', async () => {
    mockApi([buildDocument({ sizeBytes: 5 * 1024 * 1024 })]);
    put.mockResolvedValue(
      apiData(
        buildDocument({ status: 'queued', progress: 0, sizeBytes: 3 * 1024 * 1024, version: 2 }),
        202,
      ),
    );
    renderList();

    const button = await openMenu('Delivery policy');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Replace file' }));
    const dialog = screen.getByRole('dialog', { name: 'Replace file' });
    expect(dialog).toHaveTextContent('Delivery policy');
    expect(within(dialog).getByLabelText('Choose file')).not.toHaveAttribute('multiple');
    chooseFile('policy-v2.pdf');

    await waitFor(() =>
      expect(put).toHaveBeenCalledWith(
        '/api/orgs/{orgId}/documents/{id}/file',
        expect.objectContaining({ params: { path: { orgId: organization.id, id: 'doc-1' } } }),
      ),
    );
    expect(uploadedFileName(put.mock.calls[0])).toBe('policy-v2.pdf');
    expect(await screen.findByText('Queued')).toBeInTheDocument();
    expect(screen.getByText('3 MB')).toBeInTheDocument();
    expect(screen.queryByText('5 MB')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('RF-DOC-10 only the first of several dropped files is replaced', async () => {
    mockApi([buildDocument()]);
    put.mockResolvedValue(apiData(buildDocument({ status: 'queued', progress: 0 }), 202));
    renderList();

    await openMenu('Delivery policy');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Replace file' }));
    fireEvent.drop(screen.getByRole('group', { name: 'New file' }), {
      dataTransfer: { files: [new File(['a'], 'first.pdf'), new File(['b'], 'second.pdf')] },
    });

    await waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    expect(uploadedFileName(put.mock.calls[0])).toBe('first.pdf');
  });

  it('RF-DOC-10 cancel closes the replace dialog without calling the API', async () => {
    mockApi([buildDocument()]);
    renderList();

    const button = await openMenu('Delivery policy');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Replace file' }));
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Replace file' })).getByRole('button', {
        name: 'Cancel',
      }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
    expect(put).not.toHaveBeenCalled();
  });

  it.each([
    ['FILE_TYPE_NOT_ALLOWED', 400, {}, 'This file type is not supported.'],
    ['INVALID_TRANSITION', 400, {}, 'This action is not allowed in the current state.'],
    ['DOCUMENT_DUPLICATE', 409, { documentId: 'doc-9' }, 'This document has already been added.'],
    [
      'PLAN_LIMIT_REACHED',
      422,
      { resource: 'storageBytes', used: 4 * 1024 * 1024, limit: 5 * 1024 * 1024 },
      'Plan limit reached for storage: 4 MB of 5 MB used.',
    ],
  ])(
    'RF-DOC-10 %s shows its message in the replace dialog',
    async (code, status, details, message) => {
      mockApi([buildDocument()]);
      put.mockResolvedValue(apiFailure(status, code, details));
      renderList();

      await openMenu('Delivery policy');
      fireEvent.click(screen.getByRole('menuitem', { name: 'Replace file' }));
      chooseFile('policy-v2.pdf');

      const dialog = screen.getByRole('dialog', { name: 'Replace file' });
      expect(await within(dialog).findByRole('alert')).toHaveTextContent(message);
      expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeEnabled();
      if (code === 'DOCUMENT_DUPLICATE') {
        expect(
          within(dialog).getByRole('link', { name: 'View existing document' }),
        ).toHaveAttribute('href', '/en/app/knowledge/doc-9');
      }
    },
  );
});
