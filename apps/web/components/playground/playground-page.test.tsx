import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { buildPlaygroundResult } from '@/test-utils/playground-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { PlaygroundPage } from './playground-page';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), POST: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;

const PLAYGROUND_PATH = '/api/orgs/{orgId}/assistant/playground';

function mockSession(role: 'owner' | 'admin' | 'agent' = 'owner') {
  get.mockResolvedValue(apiData(buildMe([buildMembership(role)])));
}

async function typeQuestion(text: string) {
  const box = await screen.findByLabelText('Question');
  fireEvent.change(box, { target: { value: text } });
  return box;
}

describe('PlaygroundPage', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    post.mockReset();
    mockSession();
  });

  it('RF-AI-12 Enter sends the question and Shift+Enter does not', async () => {
    post.mockResolvedValue(apiData(buildPlaygroundResult()));
    renderInSession(<PlaygroundPage />);
    const box = await typeQuestion('When do orders ship?');

    expect(fireEvent.keyDown(box, { key: 'Enter', shiftKey: true })).toBe(true);
    expect(post).not.toHaveBeenCalled();

    fireEvent.keyDown(box, { key: 'Enter' });

    expect(await screen.findByText('Answered')).toBeInTheDocument();
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(PLAYGROUND_PATH, {
      params: { path: { orgId: 'org-1' } },
      body: { question: 'When do orders ship?', locale: 'en', history: [] },
    });
    expect(box).toHaveValue('');
  });

  it('RF-AI-12 shows a 1,000-character counter and blocks a longer question', async () => {
    renderInSession(<PlaygroundPage />);
    const box = await typeQuestion('abc');

    expect(screen.getByText(/^3 of 1,000 characters\./)).toBeInTheDocument();

    fireEvent.change(box, { target: { value: 'a'.repeat(1001) } });

    expect(screen.getByText(/^1,001 of 1,000 characters\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));
    expect(await screen.findByText('Use at most 1000 characters.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-AI-12 blocks an empty question', async () => {
    renderInSession(<PlaygroundPage />);
    await typeQuestion('   ');

    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));

    expect(await screen.findByText('This field is required.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-AI-12 sends the answer language picked next to the question', async () => {
    post.mockResolvedValue(apiData(buildPlaygroundResult()));
    renderInSession(<PlaygroundPage />);
    await typeQuestion('Quando enviam?');
    expect(screen.getByLabelText('Answer language')).toHaveValue('en');

    fireEvent.change(screen.getByLabelText('Answer language'), { target: { value: 'pt' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));

    expect(await screen.findByText('Answered')).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith(PLAYGROUND_PATH, {
      params: { path: { orgId: 'org-1' } },
      body: { question: 'Quando enviam?', locale: 'pt', history: [] },
    });
  });

  it('RF-AI-12 shows a loading state while the assistant answers', async () => {
    let resolve: (value: unknown) => void = () => undefined;
    post.mockReturnValue(
      new Promise((done) => {
        resolve = done;
      }),
    );
    renderInSession(<PlaygroundPage />);
    await typeQuestion('When do orders ship?');

    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Asking the assistant');
    expect(screen.getByRole('button', { name: 'Ask' })).toBeDisabled();

    resolve(apiData(buildPlaygroundResult()));

    expect(await screen.findByText('Answered')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('RF-AI-12 shows the question, the answer, the chunks with scores and the timings', async () => {
    post.mockResolvedValue(apiData(buildPlaygroundResult()));
    renderInSession(<PlaygroundPage />);
    await typeQuestion('When do orders ship?');

    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));

    const thread = within(await screen.findByRole('list', { name: 'Conversation' }));
    expect(thread.getByText('Orders ship within two business days.')).toBeInTheDocument();
    expect(thread.getByRole('button', { name: /Source: handbook.txt/ })).toBeInTheDocument();
    expect(thread.getByText('When do orders ship?')).toBeInTheDocument();
    const chunks = within(screen.getByRole('region', { name: 'Retrieved chunks' }));
    expect(chunks.getByText('Similarity threshold: 0.65')).toBeInTheDocument();
    expect(chunks.getByText('Score 0.82')).toBeInTheDocument();
    expect(chunks.getByText('Above threshold')).toBeInTheDocument();
    expect(chunks.getByText('Score 0.41')).toBeInTheDocument();
    expect(chunks.getByText('Below threshold')).toBeInTheDocument();
    const details = within(screen.getByRole('region', { name: 'Run details' }));
    expect(details.getByText('12 ms')).toBeInTheDocument();
    expect(details.getByText('340 ms')).toBeInTheDocument();
    expect(details.getByText('360 ms')).toBeInTheDocument();
    expect(details.getByText('fake-chat')).toBeInTheDocument();
  });

  it('RN-09 a no_match result shows the fallback and no generation timing', async () => {
    post.mockResolvedValue(
      apiData(
        buildPlaygroundResult({
          outcome: 'no_match',
          answer: 'I could not find that in our documents.',
          handoff: true,
          citations: [],
          chunks: [
            {
              ordinal: 1,
              chunkId: 'chunk-2',
              documentId: 'doc-2',
              documentTitle: 'Returns policy',
              sourceUrl: null,
              content: 'Returns are accepted for thirty days.',
              score: 0.21,
              passedThreshold: false,
            },
          ],
          timings: { rewriteMs: 0, searchMs: 9, generationMs: 0, totalMs: 10 },
          model: null,
        }),
      ),
    );
    renderInSession(<PlaygroundPage />);
    await typeQuestion('What is the weather?');

    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));

    expect(await screen.findByText('No match')).toBeInTheDocument();
    expect(screen.getByText('I could not find that in our documents.')).toBeInTheDocument();
    expect(screen.getByText('Below threshold')).toBeInTheDocument();
    expect(screen.getByText(/^Human handoff is on/)).toBeInTheDocument();
    const details = within(screen.getByRole('region', { name: 'Run details' }));
    expect(details.getByText('Search')).toBeInTheDocument();
    expect(details.queryByText('Generation')).not.toBeInTheDocument();
    expect(details.queryByText('Model')).not.toBeInTheDocument();
  });

  it('RF-AI-12 shows the monthly usage as used of limit', async () => {
    post.mockResolvedValue(apiData(buildPlaygroundResult({ quota: { used: 42, limit: 100 } })));
    renderInSession(<PlaygroundPage />);
    await typeQuestion('When do orders ship?');

    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));

    expect(await screen.findByText('42 of 100')).toBeInTheDocument();
    const meter = screen.getByRole('progressbar', { name: 'AI replies this month' });
    expect(meter).toHaveProperty('value', 42);
    expect(meter).toHaveProperty('max', 100);
  });

  it.each([
    ['RATE_LIMITED', 429, 'Too many requests. Wait a moment and try again.'],
    ['AI_UNAVAILABLE', 503, 'The AI assistant is unavailable right now. Try again later.'],
  ])('RF-UI-04 shows %s by its code and keeps the question', async (code, status, message) => {
    post.mockResolvedValue(apiFailure(status, code));
    renderInSession(<PlaygroundPage />);
    const box = await typeQuestion('When do orders ship?');

    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(box).toHaveValue('When do orders ship?');
    expect(screen.queryByText('Answered')).not.toBeInTheDocument();
  });

  async function askAndWait(question: string, turns: number) {
    const box = await typeQuestion(question);
    fireEvent.keyDown(box, { key: 'Enter' });
    await waitFor(() =>
      expect(
        within(screen.getByRole('list', { name: 'Conversation' })).getAllByRole('listitem'),
      ).toHaveLength(turns),
    );
  }

  it('RF-AI-02 the second question sends the first turn as history', async () => {
    post.mockResolvedValue(apiData(buildPlaygroundResult({ answer: 'Within two days. [1]' })));
    renderInSession(<PlaygroundPage />);

    await askAndWait('When do orders ship?', 1);
    await askAndWait('And returns?', 2);

    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenNthCalledWith(1, PLAYGROUND_PATH, {
      params: { path: { orgId: 'org-1' } },
      body: { question: 'When do orders ship?', locale: 'en', history: [] },
    });
    expect(post).toHaveBeenNthCalledWith(2, PLAYGROUND_PATH, {
      params: { path: { orgId: 'org-1' } },
      body: {
        question: 'And returns?',
        locale: 'en',
        history: [
          { role: 'user', content: 'When do orders ship?' },
          { role: 'assistant', content: 'Within two days. [1]' },
        ],
      },
    });
  });

  it('RF-AI-02 sends only the last six messages as history', async () => {
    post.mockResolvedValue(apiData(buildPlaygroundResult()));
    renderInSession(<PlaygroundPage />);

    await askAndWait('question 1', 1);
    await askAndWait('question 2', 2);
    await askAndWait('question 3', 3);
    await askAndWait('question 4', 4);
    await askAndWait('question 5', 5);

    const lastBody = post.mock.calls.at(-1)?.[1] as { body: { history: unknown[] } };
    expect(lastBody.body.history).toHaveLength(6);
  });

  it('RF-AI-02 Clear conversation empties the thread and the history', async () => {
    post.mockResolvedValue(apiData(buildPlaygroundResult()));
    renderInSession(<PlaygroundPage />);
    await typeQuestion('draft');
    expect(screen.queryByRole('button', { name: 'Clear conversation' })).not.toBeInTheDocument();
    await askAndWait('When do orders ship?', 1);

    fireEvent.click(screen.getByRole('button', { name: 'Clear conversation' }));

    expect(screen.queryByRole('list', { name: 'Conversation' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Retrieved chunks' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear conversation' })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Question')).toHaveFocus());

    await askAndWait('And returns?', 1);

    expect(post).toHaveBeenLastCalledWith(PLAYGROUND_PATH, {
      params: { path: { orgId: 'org-1' } },
      body: { question: 'And returns?', locale: 'en', history: [] },
    });
  });

  it('RF-AI-02 shows the question as rewritten for the search only when it changed', async () => {
    post
      .mockResolvedValueOnce(apiData(buildPlaygroundResult()))
      .mockResolvedValueOnce(
        apiData(buildPlaygroundResult({ standaloneQuestion: 'What is the returns window?' })),
      );
    renderInSession(<PlaygroundPage />);

    await askAndWait('When do orders ship?', 1);
    expect(screen.queryByText(/^Searched as:/)).not.toBeInTheDocument();
    await askAndWait('And returns?', 2);

    expect(screen.getAllByText(/^Searched as:/)).toHaveLength(1);
    expect(screen.getByText('Searched as: What is the returns window?')).toBeInTheDocument();
  });

  it('RF-AI-08 a citation marker in the answer opens its source', async () => {
    post.mockResolvedValue(apiData(buildPlaygroundResult()));
    renderInSession(<PlaygroundPage />);
    await askAndWait('When do orders ship?', 1);

    fireEvent.click(screen.getByRole('button', { name: /Source: handbook.txt/ }));

    const popover = screen.getByRole('dialog', { name: 'handbook.txt' });
    expect(popover).toHaveTextContent('Orders ship within two business days.');
  });

  it('RNF-07 announces the answer in a polite live region', async () => {
    post.mockResolvedValue(apiData(buildPlaygroundResult()));
    const { container } = renderInSession(<PlaygroundPage />);
    await screen.findByLabelText('Question');
    const region = container.querySelector('[aria-live="polite"]');
    expect(region).toBeEmptyDOMElement();

    await askAndWait('When do orders ship?', 1);

    expect(region).toHaveTextContent('Answered. Orders ship within two business days. [1]');
  });

  it.each(['owner', 'admin', 'agent'] as const)(
    'RF-UI-02 %s can use the playground',
    async (role) => {
      mockSession(role);
      renderInSession(<PlaygroundPage />);

      expect(await screen.findByLabelText('Question')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Playground', level: 1 })).toBeInTheDocument();
    },
  );
});
