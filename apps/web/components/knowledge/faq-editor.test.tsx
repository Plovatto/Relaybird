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

const navigation = vi.hoisted(() => ({ question: null as string | null }));

vi.mock('next/navigation', () => ({
  useSearchParams: () =>
    new URLSearchParams(navigation.question === null ? {} : { question: navigation.question }),
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;
const patch = vi.mocked(apiClient.PATCH) as unknown as ReturnType<typeof vi.fn>;
const del = vi.mocked(apiClient.DELETE) as unknown as ReturnType<typeof vi.fn>;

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

function resetMocks() {
  localStorage.clear();
  get.mockReset();
  post.mockReset();
  patch.mockReset();
  del.mockReset();
  navigation.question = null;
}

describe('FaqEditor list', () => {
  beforeEach(resetMocks);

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

const QUESTION_LIMIT = 300;
const ANSWER_LIMIT = 3000;

function typeInto(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

async function openCreateForm() {
  fireEvent.click(await screen.findByRole('button', { name: 'Add question' }));
  return screen.getByRole('form', { name: 'Add FAQ pair' });
}

describe('FaqEditor form', () => {
  beforeEach(resetMocks);

  it('RF-DOC-04 the counters follow what is typed against the API limits', async () => {
    mockApi('owner', () => apiData({ items: [], nextCursor: null }));
    renderEditor();
    await openCreateForm();

    expect(screen.getByText('0 of 300 characters')).toBeInTheDocument();
    expect(screen.getByText('0 of 3,000 characters')).toBeInTheDocument();

    typeInto('Question', '  Where is my order?  ');
    typeInto('Answer', 'Check the tracking link.');

    expect(screen.getByText('18 of 300 characters')).toBeInTheDocument();
    expect(screen.getByText('24 of 3,000 characters')).toBeInTheDocument();
  });

  it('RF-DOC-04 refuses a question over 300 and an answer over 3000 characters', async () => {
    mockApi('owner', () => apiData({ items: [], nextCursor: null }));
    renderEditor();
    const form = await openCreateForm();

    typeInto('Question', 'q'.repeat(QUESTION_LIMIT + 1));
    typeInto('Answer', 'a'.repeat(ANSWER_LIMIT + 1));
    fireEvent.click(within(form).getByRole('button', { name: 'Save' }));

    expect(await within(form).findByText('Use at most 300 characters.')).toBeInTheDocument();
    expect(within(form).getByText('Use at most 3000 characters.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-DOC-04 requires both fields', async () => {
    mockApi('owner', () => apiData({ items: [], nextCursor: null }));
    renderEditor();
    const form = await openCreateForm();

    fireEvent.click(within(form).getByRole('button', { name: 'Save' }));

    expect(await within(form).findAllByText('This field is required.')).toHaveLength(2);
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-DOC-04 sends a pair at the exact limits and closes the form', async () => {
    mockApi('owner', () => apiData({ items: [], nextCursor: null }));
    post.mockResolvedValue(apiData(buildEntry('new'), 201));
    renderEditor();
    const form = await openCreateForm();

    typeInto('Question', 'q'.repeat(QUESTION_LIMIT));
    typeInto('Answer', 'a'.repeat(ANSWER_LIMIT));
    fireEvent.click(within(form).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(screen.queryByRole('form')).not.toBeInTheDocument());
    expect(post).toHaveBeenCalledWith('/api/orgs/{orgId}/faq', {
      params: { path: { orgId: 'org-1' } },
      body: { question: 'q'.repeat(QUESTION_LIMIT), answer: 'a'.repeat(ANSWER_LIMIT) },
    });
    expect(screen.getByRole('button', { name: 'Add question' })).toHaveFocus();
  });

  it('RF-DOC-04 shows the new pair after saving', async () => {
    let created = false;
    mockApi('owner', () =>
      apiData({ items: created ? [buildEntry('new')] : [], nextCursor: null }),
    );
    post.mockImplementation(async () => {
      created = true;
      return apiData(buildEntry('new'), 201);
    });
    renderEditor();
    await openCreateForm();

    typeInto('Question', 'Question new');
    typeInto('Answer', 'Answer new');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('list', { name: 'FAQ pairs' })).toHaveTextContent(
      'Question new',
    );
  });

  it('RN-07 shows the FAQ pair limit by code when the plan is full', async () => {
    mockApi('owner', () => apiData({ items: [], nextCursor: null }));
    post.mockResolvedValue(
      apiFailure(422, 'PLAN_LIMIT_REACHED', { resource: 'faqEntries', limit: 1000, used: 1000 }),
    );
    renderEditor();
    await openCreateForm();

    typeInto('Question', 'One more?');
    typeInto('Answer', 'Yes.');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Plan limit reached: 1000 of 1000 FAQ pairs are in use.',
    );
    expect(screen.getByRole('form', { name: 'Add FAQ pair' })).toBeInTheDocument();
  });

  it('RN-07 shows the document limit by code when the first pair cannot create the document', async () => {
    mockApi('owner', () => apiData({ items: [], nextCursor: null }));
    post.mockResolvedValue(
      apiFailure(422, 'PLAN_LIMIT_REACHED', { resource: 'documents', limit: 5, used: 5 }),
    );
    renderEditor();
    await openCreateForm();

    typeInto('Question', 'First?');
    typeInto('Answer', 'Yes.');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('5 of 5 documents are in use');
  });

  it('RF-DOC-04 cancel closes the form without calling the API', async () => {
    mockApi('owner', () => apiData({ items: [], nextCursor: null }));
    renderEditor();
    const form = await openCreateForm();

    fireEvent.click(within(form).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-DOC-04 the question in the query string opens the form pre-filled', async () => {
    navigation.question = 'Do you ship abroad?';
    mockApi('owner', () => apiData({ items: [buildEntry('a')], nextCursor: null }));
    renderEditor();

    const form = await screen.findByRole('form', { name: 'Add FAQ pair' });

    expect(within(form).getByLabelText('Question')).toHaveValue('Do you ship abroad?');
    expect(within(form).getByLabelText('Question')).toHaveFocus();
    expect(within(form).getByLabelText('Answer')).toHaveValue('');
    expect(screen.getByText('19 of 300 characters')).toBeInTheDocument();
  });

  it('RF-UI-02 an agent does not get the form from the query string', async () => {
    navigation.question = 'Do you ship abroad?';
    mockApi('agent', () => apiData({ items: [buildEntry('a')], nextCursor: null }));
    renderEditor();

    expect(await screen.findByText('Question a')).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
  });

  it('RF-UI-02 an agent sees the pairs without controls', async () => {
    mockApi('agent', () => apiData({ items: [buildEntry('a')], nextCursor: null }));
    renderEditor();

    expect(await screen.findByText('Question a')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add question' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Edit/ })).not.toBeInTheDocument();
  });

  it('RF-DOC-04 editing sends only the changed field and updates the list', async () => {
    mockApi('owner', () => apiData({ items: [buildEntry('a')], nextCursor: null }));
    patch.mockResolvedValue(apiData(buildEntry('a', { answer: 'Updated answer' })));
    renderEditor();

    fireEvent.click(await screen.findByRole('button', { name: 'Edit question: Question a' }));
    const form = screen.getByRole('form', { name: 'Edit FAQ pair' });
    expect(within(form).getByLabelText('Question')).toHaveValue('Question a');
    expect(within(form).getByLabelText('Answer')).toHaveValue('Answer a');
    typeInto('Answer', 'Updated answer');
    fireEvent.click(within(form).getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Updated answer')).toBeInTheDocument();
    expect(patch).toHaveBeenCalledWith('/api/orgs/{orgId}/faq/{id}', {
      params: { path: { orgId: 'org-1', id: 'a' } },
      body: { answer: 'Updated answer' },
    });
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit question: Question a' })).toHaveFocus();
    expect(listCalls()).toHaveLength(1);
  });

  it('RF-DOC-04 saving without changes closes the form without a request', async () => {
    mockApi('owner', () => apiData({ items: [buildEntry('a')], nextCursor: null }));
    renderEditor();

    fireEvent.click(await screen.findByRole('button', { name: 'Edit question: Question a' }));
    fireEvent.click(within(screen.getByRole('form')).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(screen.queryByRole('form')).not.toBeInTheDocument());
    expect(patch).not.toHaveBeenCalled();
  });
});

describe('FaqEditor delete', () => {
  beforeEach(resetMocks);

  const twoPairs = () =>
    apiData({
      items: [buildEntry('a', { position: 1 }), buildEntry('b', { position: 2 })],
      nextCursor: null,
    });

  it('RF-DOC-04 deleting asks for confirmation naming the pair and then removes it', async () => {
    mockApi('owner', twoPairs);
    del.mockResolvedValue({ response: new Response(null, { status: 204 }) });
    renderEditor();

    fireEvent.click(await screen.findByRole('button', { name: 'Delete question: Question a' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete FAQ pair' });
    expect(dialog).toHaveTextContent('Question a');
    expect(del).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete pair' }));

    await waitFor(() => expect(screen.queryByText('Question a')).not.toBeInTheDocument());
    expect(screen.getByText('Question b')).toBeInTheDocument();
    expect(del).toHaveBeenCalledWith('/api/orgs/{orgId}/faq/{id}', {
      params: { path: { orgId: 'org-1', id: 'a' } },
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add question' })).toHaveFocus();
    expect(listCalls()).toHaveLength(1);
  });

  it('RF-UI-03 Escape cancels the delete without calling the API', async () => {
    mockApi('owner', twoPairs);
    renderEditor();

    fireEvent.click(await screen.findByRole('button', { name: 'Delete question: Question a' }));
    fireEvent(
      screen.getByRole('dialog', { name: 'Delete FAQ pair' }),
      new Event('cancel', { cancelable: true }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Question a')).toBeInTheDocument();
    expect(del).not.toHaveBeenCalled();
  });

  it('RF-UI-03 the cancel button keeps the pair', async () => {
    mockApi('owner', twoPairs);
    renderEditor();

    fireEvent.click(await screen.findByRole('button', { name: 'Delete question: Question b' }));
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Delete FAQ pair' })).getByRole('button', {
        name: 'Cancel',
      }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Question b')).toBeInTheDocument();
    expect(del).not.toHaveBeenCalled();
  });

  it('RN-01 a pair that no longer exists shows the error inside the dialog', async () => {
    mockApi('owner', twoPairs);
    del.mockResolvedValue(apiFailure(404, 'NOT_FOUND'));
    renderEditor();

    fireEvent.click(await screen.findByRole('button', { name: 'Delete question: Question a' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete FAQ pair' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete pair' }));

    expect(await within(dialog).findByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Question b')).toBeInTheDocument();
  });

  it('RF-UI-02 an agent has no delete control', async () => {
    mockApi('agent', twoPairs);
    renderEditor();

    expect(await screen.findByText('Question a')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Delete/ })).not.toBeInTheDocument();
  });
});
