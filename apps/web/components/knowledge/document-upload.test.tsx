import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import type { DocumentDetail } from '@/lib/api/documents';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { DocumentList } from './document-list';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), POST: vi.fn() },
}));

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;

function buildDocument(id: string): DocumentDetail {
  return {
    id,
    title: `Document ${id}`,
    sourceType: 'pdf',
    sourceUrl: null,
    sizeBytes: 2048,
    status: 'queued',
    progress: 0,
    errorCode: null,
    chunkCount: 0,
    citationCount: 0,
    isActive: true,
    version: 0,
    createdAt: '2026-03-04T12:00:00.000Z',
    createdBy: { id: 'user-1', name: 'Ana Souza' },
  };
}

function buildFile(name: string, content = 'content') {
  return new File([content], name, { type: 'application/pdf' });
}

function mockGet(role: 'owner' | 'agent' = 'owner') {
  get.mockImplementation(async (path: string) => {
    if (path === '/api/me') {
      return apiData(buildMe([buildMembership(role)]));
    }
    return apiData({ items: [], nextCursor: null });
  });
}

function renderList() {
  return renderInSession(<DocumentList organization={buildMembership('owner').organization} />);
}

function uploadedFileName(call: unknown[]): string {
  const options = call[1] as { bodySerializer: () => FormData };
  const file = options.bodySerializer().get('file');
  return file instanceof File ? file.name : '';
}

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe('Document upload', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    post.mockReset();
    mockGet();
  });

  it('RF-DOC-01 dropping two files uploads them in sequence', async () => {
    const first = deferred<unknown>();
    post.mockReturnValueOnce(first.promise).mockResolvedValueOnce(apiData(buildDocument('b'), 202));
    renderList();

    const dropzone = await screen.findByRole('group', { name: 'Add documents' });
    fireEvent.drop(dropzone, { dataTransfer: { files: [buildFile('a.pdf'), buildFile('b.pdf')] } });

    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(uploadedFileName(post.mock.calls[0] ?? [])).toBe('a.pdf');
    expect(post.mock.calls[0]?.[1]).toMatchObject({ params: { path: { orgId: 'org-1' } } });
    expect(screen.getByText('Uploading')).toBeInTheDocument();
    expect(screen.getByText('Waiting')).toBeInTheDocument();

    first.resolve(apiData(buildDocument('a'), 202));

    await waitFor(() => expect(post).toHaveBeenCalledTimes(2));
    expect(uploadedFileName(post.mock.calls[1] ?? [])).toBe('b.pdf');
    expect(await screen.findAllByText('Queued for processing')).toHaveLength(2);
  });

  it('RF-DOC-01 the choose button opens the file input and the selected files upload', async () => {
    post.mockResolvedValue(apiData(buildDocument('a'), 202));
    renderList();

    const input = await screen.findByLabelText('Choose files');
    const openPicker = vi.spyOn(input as HTMLInputElement, 'click');
    const button = screen.getByRole('button', { name: 'Choose files' });
    button.focus();
    expect(button).toHaveFocus();
    fireEvent.click(button);

    expect(openPicker).toHaveBeenCalledTimes(1);
    expect(input).toHaveAttribute('multiple');
    fireEvent.change(input, { target: { files: [buildFile('guide.pdf')] } });

    expect(await screen.findByText('guide.pdf')).toBeInTheDocument();
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Queued for processing')).toBeInTheDocument();
  });

  it('RF-DOC-01 clearing finished uploads removes their rows', async () => {
    post.mockResolvedValue(apiData(buildDocument('a'), 202));
    renderList();

    fireEvent.change(await screen.findByLabelText('Choose files'), {
      target: { files: [buildFile('guide.pdf')] },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Clear finished' }));

    expect(screen.queryByText('guide.pdf')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear finished' })).not.toBeInTheDocument();
  });

  it.each([
    ['FILE_TYPE_NOT_ALLOWED', 422, {}, 'This file type is not supported.'],
    ['DOCUMENT_TOO_LARGE', 422, {}, 'This document is too large.'],
    ['RATE_LIMITED', 429, { retryAfterSeconds: 120 }, 'Try again in 2 minutes'],
    [
      'PLAN_LIMIT_REACHED',
      422,
      { resource: 'documents', used: 10, limit: 10 },
      'Plan limit reached for documents: 10 of 10 used.',
    ],
    [
      'PLAN_LIMIT_REACHED',
      422,
      { resource: 'storageBytes', used: 4 * 1024 * 1024, limit: 5 * 1024 * 1024 },
      'Plan limit reached for storage: 4 MB of 5 MB used.',
    ],
  ])('RF-DOC-01 %s shows its message on the file row', async (code, status, details, message) => {
    post.mockResolvedValue(apiFailure(status, code, details));
    renderList();

    fireEvent.change(await screen.findByLabelText('Choose files'), {
      target: { files: [buildFile('guide.pdf')] },
    });

    const row = (await screen.findByText('guide.pdf')).closest('li') as HTMLElement;
    expect(await within(row).findByRole('alert')).toHaveTextContent(message);
  });

  it('RF-DOC-05 a duplicate links to the existing document', async () => {
    post.mockResolvedValue(apiFailure(409, 'DOCUMENT_DUPLICATE', { documentId: 'doc-9' }));
    renderList();

    fireEvent.change(await screen.findByLabelText('Choose files'), {
      target: { files: [buildFile('guide.pdf')] },
    });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('This document has already been added.');
    expect(within(alert).getByRole('link', { name: 'View existing document' })).toHaveAttribute(
      'href',
      '/en/app/knowledge/doc-9',
    );
  });

  it('RF-DOC-01 a failed upload does not stop the next file', async () => {
    post
      .mockResolvedValueOnce(apiFailure(422, 'FILE_TYPE_NOT_ALLOWED'))
      .mockResolvedValueOnce(apiData(buildDocument('b'), 202));
    renderList();

    fireEvent.change(await screen.findByLabelText('Choose files'), {
      target: { files: [buildFile('a.exe'), buildFile('b.pdf')] },
    });

    expect(await screen.findByText('Queued for processing')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('This file type is not supported.');
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('RF-UI-02 an agent sees no upload controls', async () => {
    mockGet('agent');
    renderList();

    expect(
      await screen.findByText('Documents added by owners and admins will appear here.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Add documents' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Choose files' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Choose files')).not.toBeInTheDocument();
  });
});
