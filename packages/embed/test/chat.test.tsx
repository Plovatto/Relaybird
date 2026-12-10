import { fireEvent, screen, waitFor } from '@testing-library/dom';
import type { ComponentProps } from 'preact';
import { act } from 'preact/test-utils';
import { VisitorError } from '../src/chat/visitor-error';
import { EmbedChat } from '../src/components/embed-chat';
import { WIDGET_DICTIONARY } from '../src/dictionary';
import { failingReady, fakeApi, fakeSocket, tokenStoreWith, visitorEcho } from './chat-doubles';
import { embedConfig, PUBLIC_KEY, visitorMessage } from './fixtures';
import { renderUi } from './render';

const API_URL = 'https://api.relaybird.example';
const PARENT_ORIGIN = 'https://customer.example';
const LABELS = { en: 'Your message', pt: 'Sua mensagem' } as const;

type Setup = Readonly<{
  token?: string;
  api?: Parameters<typeof fakeApi>[0];
  socket?: Parameters<typeof fakeSocket>[0];
  locale?: 'en' | 'pt';
  chat?: Partial<ComponentProps<typeof EmbedChat>>;
}>;

let locale: 'en' | 'pt' = 'en';

function setup(options: Setup = {}) {
  const { token, api, socket, chat } = options;
  locale = options.locale ?? 'en';
  const visitorApi = fakeApi(api);
  const fake = fakeSocket(socket);
  const { store } = tokenStoreWith(token);
  renderUi(
    <EmbedChat
      config={embedConfig()}
      publicKey={PUBLIC_KEY}
      locale={locale}
      dictionary={WIDGET_DICTIONARY[locale]}
      apiUrl={API_URL}
      chat={{ api: visitorApi, tokenStore: store, connect: fake.connect }}
      {...chat}
    />,
  );
  return { api: visitorApi, fake, store };
}

function composer() {
  return screen.getByRole('textbox', { name: LABELS[locale] });
}

function type(text: string) {
  void act(() => {
    fireEvent.input(composer(), { target: { value: text } });
  });
}

function inAct(action: () => void) {
  void act(() => {
    action();
  });
}

async function sendText(text: string) {
  type(text);
  await act(async () => {
    fireEvent.keyDown(composer(), { key: 'Enter' });
  });
}

async function connected(fake: ReturnType<typeof fakeSocket>) {
  await waitFor(() => expect(fake.connect).toHaveBeenCalled());
}

function aiAnswer(overrides = {}) {
  return visitorMessage({
    id: 'answer-1',
    content: 'Orders ship within **two business days** [1].',
    citations: [
      {
        ordinal: 1,
        documentTitle: 'shipping.txt',
        snippet: 'Orders ship within two business days.',
        sourceUrl: 'https://docs.example/shipping',
      },
    ],
    ...overrides,
  });
}

describe('embed chat sessions', () => {
  it('RF-WID-04 the first message creates a session and stores the token', async () => {
    const { api, store, fake } = setup();

    await sendText('Do orders ship fast?');

    await waitFor(() => expect(fake.socket.send).toHaveBeenCalledTimes(1));
    expect(api.createSession).toHaveBeenCalledTimes(1);
    expect(api.createSession).toHaveBeenCalledWith({ locale: 'en' });
    expect(store.get()).toBe('vt_new');
    expect(fake.connect).toHaveBeenCalledTimes(1);
    expect(fake.connect.mock.calls[0]?.[0]).toMatchObject({
      apiUrl: API_URL,
      token: 'vt_new',
      publicKey: PUBLIC_KEY,
    });
    expect(fake.socket.send).toHaveBeenCalledWith(
      expect.objectContaining({ content: 'Do orders ship fast?', clientId: expect.any(String) }),
    );
    expect(await screen.findByText('Do orders ship fast?')).toBeInTheDocument();
  });

  it('RF-WID-04 no session and no socket exist before the first message', () => {
    const { api, fake } = setup();

    expect(api.createSession).not.toHaveBeenCalled();
    expect(fake.connect).not.toHaveBeenCalled();
  });

  it('RF-WID-04 a stored token restores the open conversation without a new session', async () => {
    const history = [
      visitorEcho('Where is my order?', 'old-question'),
      aiAnswer({ id: 'old-answer', content: 'It ships tomorrow.', citations: [] }),
    ];
    const { api, fake } = setup({
      token: 'vt_stored',
      api: {
        conversation: vi.fn(() =>
          Promise.resolve({ conversation: { id: 'c1', status: 'ai' as const, messages: history } }),
        ),
      },
    });

    expect(await screen.findByText('Where is my order?')).toBeInTheDocument();
    expect(screen.getByText('It ships tomorrow.')).toBeInTheDocument();
    expect(api.conversation).toHaveBeenCalledWith('vt_stored');
    expect(api.createSession).not.toHaveBeenCalled();
    await connected(fake);
    expect(fake.connect).toHaveBeenCalledTimes(1);
  });

  it('RF-WID-04 an invalid session drops the token and creates a new one for the message', async () => {
    const send = vi
      .fn()
      .mockRejectedValueOnce(new VisitorError('VISITOR_SESSION_INVALID'))
      .mockImplementation((body: { content: string }) =>
        Promise.resolve(visitorEcho(body.content)),
      );
    const { api, store } = setup({ token: 'vt_expired', socket: { send } });

    await sendText('Hello again');

    await waitFor(() => expect(store.get()).toBe('vt_new'));
    expect(api.createSession).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Hello again')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('RF-WID-04 a refused socket handshake drops the stored token', async () => {
    const { store, fake } = setup({ token: 'vt_stored' });
    await connected(fake);

    await act(async () => {
      fake.refuse('VISITOR_SESSION_INVALID');
    });

    expect(store.get()).toBeNull();
    await waitFor(() => expect(fake.socket.close).toHaveBeenCalled());
  });

  it('RN-19 a disabled widget shows the unavailable state and blocks the composer', async () => {
    setup({
      token: 'vt_stored',
      api: { conversation: vi.fn(() => Promise.reject(new VisitorError('WIDGET_DISABLED'))) },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This chat is not available right now.',
    );
    expect(composer()).toHaveAttribute('readonly');
  });

  it('RF-WID-05 falls back to the REST route when the socket cannot connect', async () => {
    const answer = aiAnswer();
    const sendMessage = vi.fn((_token: string, body: { content: string }) =>
      Promise.resolve({ message: visitorEcho(body.content), answer, status: 'ai' as const }),
    );
    const { fake } = setup({
      socket: { ready: failingReady('NETWORK_ERROR') },
      api: { sendMessage },
    });

    await sendText('Do orders ship fast?');

    expect(await screen.findByRole('button', { name: /shipping\.txt/ })).toBeInTheDocument();
    expect(sendMessage).toHaveBeenCalledWith(
      'vt_new',
      expect.objectContaining({ content: 'Do orders ship fast?' }),
    );
    expect(fake.socket.close).toHaveBeenCalled();
  });
});

describe('embed chat composer', () => {
  it('RF-WID-05 Enter sends the message', async () => {
    const { fake } = setup();

    await sendText('Hello');

    await waitFor(() => expect(fake.socket.send).toHaveBeenCalledTimes(1));
    expect(composer()).toHaveValue('');
  });

  it('RF-WID-05 sends from a host page that is not a secure context', async () => {
    const real = globalThis.crypto;
    vi.stubGlobal('crypto', {
      getRandomValues: (array: Uint8Array<ArrayBuffer>) => real.getRandomValues(array),
    });
    try {
      const { fake } = setup();

      await sendText('Hello');

      await waitFor(() =>
        expect(fake.socket.send).toHaveBeenCalledWith(
          expect.objectContaining({ clientId: expect.stringMatching(/^[0-9a-f-]{36}$/) }),
        ),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('RF-WID-05 Shift+Enter breaks the line instead of sending', async () => {
    const { fake } = setup();
    type('Hello');

    const notPrevented = fireEvent.keyDown(composer(), { key: 'Enter', shiftKey: true });
    await act(async () => undefined);

    expect(notPrevented).toBe(true);
    expect(fake.socket.send).not.toHaveBeenCalled();
    expect(composer()).toHaveValue('Hello');
  });

  it('RN-26 the composer stops at 1,000 characters and shows the counter', () => {
    setup();

    type('a'.repeat(1200));

    expect(composer()).toHaveAttribute('maxlength', '1000');
    expect(composer()).toHaveValue('a'.repeat(1000));
    expect(screen.getByText('1000/1000')).toBeInTheDocument();
  });

  it('RF-WID-05 the send button stays off while the message is empty', () => {
    setup();

    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    type('   ');
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    type('Hi');
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();
  });

  it('RF-WID-05 a failed message comes back to the composer with the error', async () => {
    const { fake } = setup({
      socket: { send: vi.fn(() => Promise.reject(new VisitorError('INTERNAL_ERROR'))) },
    });

    await sendText('Hello');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your message could not be sent. Please try again.',
    );
    await waitFor(() => expect(composer()).toHaveValue('Hello'));
    expect(screen.queryByText('Hello')).not.toBeInTheDocument();
    expect(fake.socket.close).not.toHaveBeenCalled();
  });

  it('RF-WID-05 RATE_LIMITED shows the retry time in Portuguese', async () => {
    setup({
      locale: 'pt',
      socket: { send: vi.fn(() => Promise.reject(new VisitorError('RATE_LIMITED', 45))) },
    });

    await sendText('Oi');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Você está enviando mensagens rápido demais. Tente novamente em 45 s.',
    );
  });

  it('RF-WID-05 RATE_LIMITED from the REST route shows the retry time in minutes', async () => {
    setup({
      socket: { ready: failingReady('NETWORK_ERROR') },
      api: { sendMessage: vi.fn(() => Promise.reject(new VisitorError('RATE_LIMITED', 3600))) },
    });

    await sendText('Hello');

    expect(await screen.findByRole('alert')).toHaveTextContent('Try again in 60 min.');
  });
});

describe('embed chat answers', () => {
  it('RF-AI-08 deltas render as plain text and message:done replaces them with Markdown', async () => {
    const { fake } = setup();
    await sendText('Do orders ship fast?');
    await connected(fake);

    inAct(() => {
      fake.typing(true);
      fake.delta('answer-1', 'Orders ship within **two');
    });
    inAct(() => fake.delta('answer-1', ' business days** [1].'));

    const streaming = screen.getByText('Orders ship within **two business days** [1].');
    expect(streaming.tagName).toBe('P');
    expect(streaming).toHaveAttribute('aria-hidden', 'true');
    expect(document.querySelector('strong')).toBeNull();

    inAct(() => {
      fake.done(aiAnswer());
      fake.typing(false);
    });

    expect(document.querySelector('strong')).toHaveTextContent('two business days');
    expect(screen.queryByText(/\*\*/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /shipping\.txt/ })).toBeInTheDocument();
  });

  it('RF-WID-11 the typing indicator follows the typing event', async () => {
    const { fake } = setup();
    await sendText('Hello');
    await connected(fake);

    inAct(() => fake.typing(true));
    expect(screen.getByText('The assistant is typing')).toBeInTheDocument();

    inAct(() => fake.typing(false));
    expect(screen.queryByText('The assistant is typing')).not.toBeInTheDocument();
  });

  it('RF-WID-11 new messages are announced politely through the conversation log', async () => {
    const { fake } = setup();
    await sendText('Hello');
    await connected(fake);

    inAct(() => fake.done(aiAnswer({ content: 'Hi there.', citations: [] })));

    const log = screen.getByRole('log', { name: 'Conversation' });
    expect(log).toHaveAttribute('aria-live', 'polite');
    expect(log).toHaveTextContent('Hi there.');
  });

  it('SEG-06 raw HTML in an answer renders as text', async () => {
    const { fake } = setup();
    await sendText('Hello');
    await connected(fake);

    inAct(() =>
      fake.done(aiAnswer({ content: '<img src=x onerror=alert(1)> <b>bold</b>', citations: [] })),
    );

    expect(screen.getByText('<img src=x onerror=alert(1)> <b>bold</b>')).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
    expect(document.querySelector('b')).toBeNull();
  });

  it('SEG-06 only https links render and they open safely', async () => {
    const { fake } = setup();
    await sendText('Hello');
    await connected(fake);

    inAct(() =>
      fake.done(
        aiAnswer({
          content:
            '[ok](https://docs.example/a) and [bad](javascript:alert(1)) and [plain](http://x.example)',
          citations: [],
        }),
      ),
    );

    const link = screen.getByRole('link', { name: 'ok' });
    expect(link).toHaveAttribute('href', 'https://docs.example/a');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer nofollow');
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('RF-AI-08 a source chip opens its title, snippet and https link', async () => {
    const { fake } = setup();
    await sendText('Hello');
    await connected(fake);
    inAct(() => fake.done(aiAnswer()));

    const chip = screen.getByRole('button', { name: /shipping\.txt/ });
    expect(chip).toHaveAttribute('aria-expanded', 'false');
    inAct(() => fireEvent.click(chip));

    const popover = screen.getByRole('dialog', { name: 'shipping.txt' });
    expect(chip).toHaveAttribute('aria-expanded', 'true');
    expect(popover).toHaveTextContent('Orders ship within two business days.');
    expect(screen.getByRole('link', { name: /Open source/ })).toHaveAttribute(
      'href',
      'https://docs.example/shipping',
    );

    inAct(() => fireEvent.click(chip));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('RF-AI-08 a source without an https address shows no link', async () => {
    const { fake } = setup();
    await sendText('Hello');
    await connected(fake);
    inAct(() =>
      fake.done(
        aiAnswer({
          citations: [
            {
              ordinal: 1,
              documentTitle: 'shipping.txt',
              snippet: 'Orders ship within two business days.',
              sourceUrl: 'http://docs.example/insecure',
            },
          ],
        }),
      ),
    );

    inAct(() => fireEvent.click(screen.getByRole('button', { name: /shipping\.txt/ })));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Open source/ })).not.toBeInTheDocument();
  });

  it('RF-WID-11 Escape closes the source popover and returns focus to its chip', async () => {
    const { fake } = setup();
    await sendText('Hello');
    await connected(fake);
    inAct(() => fake.done(aiAnswer()));
    const chip = screen.getByRole('button', { name: /shipping\.txt/ });
    inAct(() => fireEvent.click(chip));
    const link = screen.getByRole('link', { name: /Open source/ });
    link.focus();
    const reachedDocument = vi.fn();
    document.addEventListener('keydown', reachedDocument);

    inAct(() => fireEvent.keyDown(link, { key: 'Escape' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(chip).toHaveFocus();
    expect(reachedDocument).not.toHaveBeenCalled();
    document.removeEventListener('keydown', reachedDocument);
  });

  it('RF-AI-08 a click outside the message closes the popover', async () => {
    const { fake } = setup();
    await sendText('Hello');
    await connected(fake);
    inAct(() => fake.done(aiAnswer()));
    inAct(() => fireEvent.click(screen.getByRole('button', { name: /shipping\.txt/ })));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    inAct(() => fireEvent.pointerDown(document.body));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('RF-WID-04 the visitor message shows once when message:new arrives around the ack', async () => {
    const { fake } = setup();
    await sendText('Hello');
    await waitFor(() => expect(fake.socket.send).toHaveBeenCalled());

    inAct(() => fake.message(visitorEcho('Hello', 'visitor-message')));
    await act(async () => undefined);

    expect(screen.getAllByText('Hello')).toHaveLength(1);
  });

  it('RF-WID-04 reconnecting restores the conversation again', async () => {
    const { api, fake } = setup({ token: 'vt_stored' });
    await connected(fake);
    await waitFor(() => expect(api.conversation).toHaveBeenCalledTimes(1));

    inAct(() => fake.reconnect());

    await waitFor(() => expect(api.conversation).toHaveBeenCalledTimes(2));
  });
});

describe('embed chat bridge', () => {
  function createParent() {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const parent = frame.contentWindow;
    if (!parent) {
      throw new Error('the test iframe has no window');
    }
    const post = vi.spyOn(parent, 'postMessage').mockImplementation(() => undefined);
    return { parent, post };
  }

  function fromParent(parent: Window, data: unknown) {
    inAct(() => {
      window.dispatchEvent(
        new MessageEvent('message', { data, origin: PARENT_ORIGIN, source: parent }),
      );
    });
  }

  function init(parent: Window) {
    fromParent(parent, {
      source: 'relaybird',
      type: 'init',
      publicKey: PUBLIC_KEY,
      pageUrl: `${PARENT_ORIGIN}/pricing`,
    });
  }

  it('RF-WID-03 unread is posted to the loader while the panel is closed and stops once it opens', async () => {
    const { parent, post } = createParent();
    const { fake } = setup({ chat: { parent } });
    init(parent);
    await sendText('Hello');
    await connected(fake);

    inAct(() => fake.done(aiAnswer({ citations: [] })));
    expect(post).toHaveBeenCalledWith(
      { source: 'relaybird', type: 'unread', count: 1 },
      PARENT_ORIGIN,
    );

    fromParent(parent, { source: 'relaybird', type: 'open' });
    post.mockClear();
    inAct(() => fake.done(aiAnswer({ id: 'answer-2', citations: [] })));

    expect(post).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: 'unread' }),
      expect.anything(),
    );
  });

  it('RF-WID-04 the verified parent origin and page address travel with the session and message', async () => {
    const { parent } = createParent();
    const { api, fake } = setup({ chat: { parent } });
    init(parent);

    await sendText('Hello');

    await waitFor(() => expect(fake.socket.send).toHaveBeenCalled());
    expect(api.createSession).toHaveBeenCalledWith({ locale: 'en', pageOrigin: PARENT_ORIGIN });
    expect(fake.socket.send).toHaveBeenCalledWith(
      expect.objectContaining({ pageUrl: `${PARENT_ORIGIN}/pricing` }),
    );
    expect(fake.connect.mock.calls[0]?.[0]).toMatchObject({ pageOrigin: PARENT_ORIGIN });
  });
});
