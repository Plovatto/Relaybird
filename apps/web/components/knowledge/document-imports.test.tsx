import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { downloadTextFile } from '@/components/recovery-codes/download-text-file';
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

vi.mock('@/components/recovery-codes/download-text-file', () => ({
  downloadTextFile: vi.fn(),
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;

const IMPORTED: DocumentDetail = {
  id: 'doc-1',
  title: 'faq.csv',
  sourceType: 'csv',
  sourceUrl: null,
  sizeBytes: 64,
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

async function openDialog(name: string) {
  fireEvent.click(await screen.findByRole('button', { name }));
  return screen.findByRole('dialog', { name });
}

async function submitUrl(url: string) {
  const dialog = await openDialog('Import URL');
  fireEvent.change(within(dialog).getByLabelText('Page address'), { target: { value: url } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Import' }));
  return dialog;
}

async function submitCsv(file?: File) {
  const dialog = await openDialog('Import FAQ CSV');
  if (file) {
    fireEvent.change(within(dialog).getByLabelText('CSV file'), { target: { files: [file] } });
  }
  fireEvent.click(within(dialog).getByRole('button', { name: 'Import' }));
  return dialog;
}

function csvFile() {
  return new File(['question,answer\nHours?,9 to 6\n'], 'faq.csv', { type: 'text/csv' });
}

function uploadedFileName(call: unknown[]): string {
  const options = call[1] as { bodySerializer: () => FormData };
  const file = options.bodySerializer().get('file');
  return file instanceof File ? file.name : '';
}

describe('Document imports', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    post.mockReset();
    vi.mocked(downloadTextFile).mockReset();
    mockGet();
  });

  it('RF-DOC-02 rejects an address that is not http or https before calling the API', async () => {
    renderList();

    await submitUrl('ftp://example.com/help');

    expect(
      await screen.findByText('Enter a valid address starting with http:// or https://.'),
    ).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-DOC-02 rejects text that is not an address and an empty field', async () => {
    renderList();

    const dialog = await submitUrl('not an address');
    expect(
      await within(dialog).findByText('Enter a valid address starting with http:// or https://.'),
    ).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText('Page address'), { target: { value: '  ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Import' }));

    expect(await within(dialog).findByText('This field is required.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-DOC-02 imports the address and closes the dialog', async () => {
    post.mockResolvedValue(apiData({ ...IMPORTED, sourceType: 'url' }, 202));
    renderList();

    await submitUrl('https://example.com/help');

    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(post).toHaveBeenCalledWith('/api/orgs/{orgId}/documents/url', {
      params: { path: { orgId: 'org-1' } },
      body: { url: 'https://example.com/help' },
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('SEG-12 a blocked address shows the URL_BLOCKED message and keeps the dialog open', async () => {
    post.mockResolvedValue(apiFailure(422, 'URL_BLOCKED'));
    renderList();

    const dialog = await submitUrl('http://127.0.0.1/');

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'This address cannot be imported.',
    );
    expect(screen.getByRole('dialog', { name: 'Import URL' })).toBeInTheDocument();
  });

  it('RF-DOC-05 a duplicate address links to the existing document', async () => {
    post.mockResolvedValue(apiFailure(409, 'DOCUMENT_DUPLICATE', { documentId: 'doc-9' }));
    renderList();

    const dialog = await submitUrl('https://example.com/help');

    const alert = await within(dialog).findByRole('alert');
    expect(alert).toHaveTextContent('This document has already been added.');
    expect(within(alert).getByRole('link', { name: 'View existing document' })).toHaveAttribute(
      'href',
      '/en/app/knowledge/doc-9',
    );
  });

  it('RF-DOC-03 requires a file before calling the API', async () => {
    renderList();

    const dialog = await submitCsv();

    expect(await within(dialog).findByText('This field is required.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-DOC-03 imports the chosen CSV and closes the dialog', async () => {
    post.mockResolvedValue(apiData(IMPORTED, 202));
    renderList();

    await submitCsv(csvFile());

    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(post.mock.calls[0]?.[0]).toBe('/api/orgs/{orgId}/documents/faq-csv');
    expect(post.mock.calls[0]?.[1]).toMatchObject({ params: { path: { orgId: 'org-1' } } });
    expect(uploadedFileName(post.mock.calls[0] ?? [])).toBe('faq.csv');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('RF-DOC-03 lists each row error as row, column and reason', async () => {
    post.mockResolvedValue(
      apiFailure(400, 'VALIDATION_FAILED', {
        rows: [
          { row: 3, column: 'answer', reason: 'empty' },
          { row: 5, column: 'question', reason: 'too_long' },
          { row: 1, column: 'file', reason: 'malformed' },
        ],
        errorCount: 25,
      }),
    );
    renderList();

    const dialog = await submitCsv(csvFile());

    const alert = await within(dialog).findByRole('alert');
    const items = within(alert)
      .getAllByRole('listitem')
      .map((item) => item.textContent);
    expect(items).toEqual([
      'Row 3, answer: cannot be empty',
      'Row 5, question: is too long',
      'Row 1, file: could not be read as CSV',
    ]);
    expect(alert).toHaveTextContent('And 22 more.');
    expect(screen.getByRole('dialog', { name: 'Import FAQ CSV' })).toBeInTheDocument();
  });

  it('RF-DOC-03 shows the generic message when the rejection has no row details', async () => {
    post.mockResolvedValue(apiFailure(422, 'FILE_TYPE_NOT_ALLOWED'));
    renderList();

    const dialog = await submitCsv(csvFile());

    const alert = await within(dialog).findByRole('alert');
    expect(alert).toHaveTextContent('This file type is not supported.');
    expect(within(alert).queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('RF-DOC-03 downloads the template with the question and answer header', async () => {
    renderList();

    const dialog = await openDialog('Import FAQ CSV');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Download the template' }));

    expect(downloadTextFile).toHaveBeenCalledWith(
      'faq-template.csv',
      expect.stringMatching(/^question,answer/),
    );
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-DOC-01 closes a dialog without importing when cancelled', async () => {
    renderList();

    const dialog = await openDialog('Import URL');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-UI-02 an agent sees no import buttons', async () => {
    mockGet('agent');
    renderList();

    expect(
      await screen.findByText('Documents added by owners and admins will appear here.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Import URL' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Import FAQ CSV' })).not.toBeInTheDocument();
  });
});
