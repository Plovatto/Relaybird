import { connectVisitorSocket, type VisitorSocketHandlers } from '../src/chat/visitor-socket';
import { PUBLIC_KEY, visitorMessage } from './fixtures';

type Listener = (payload?: unknown) => void;

const sockets = vi.hoisted(() => ({
  created: [] as unknown[],
}));

vi.mock('socket.io-client', () => ({
  io: (url: string, options: unknown) => {
    const listeners = new Map<string, Listener>();
    const socket = {
      url,
      options,
      active: true,
      listeners,
      on: (event: string, listener: Listener) => {
        listeners.set(event, listener);
      },
      removeAllListeners: vi.fn(),
      disconnect: vi.fn(),
      emitted: [] as unknown[][],
      timeout: () => ({
        emit: (...args: unknown[]) => {
          socket.emitted.push(args);
        },
      }),
    };
    sockets.created.push(socket);
    return socket;
  },
}));

type FakeSocket = Readonly<{
  url: string;
  options: { auth: Record<string, string>; transports: string[]; withCredentials: boolean };
  listeners: Map<string, Listener>;
  removeAllListeners: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  emitted: unknown[][];
  active: boolean;
}>;

function handlers(): VisitorSocketHandlers {
  return {
    onMessage: vi.fn(),
    onDelta: vi.fn(),
    onDone: vi.fn(),
    onTyping: vi.fn(),
    onStatus: vi.fn(),
    onReconnect: vi.fn(),
    onRefused: vi.fn(),
  };
}

function connect(overrides: Partial<VisitorSocketHandlers> = {}, pageOrigin?: string) {
  const wired = { ...handlers(), ...overrides };
  const socket = connectVisitorSocket({
    apiUrl: 'https://api.relaybird.example',
    token: 'vt_abc',
    publicKey: PUBLIC_KEY,
    pageOrigin,
    handlers: wired,
  });
  const fake = sockets.created.at(-1) as FakeSocket;
  const fire = (event: string, payload?: unknown) => fake.listeners.get(event)?.(payload);
  return { socket, fake, fire, wired };
}

describe('visitor socket', () => {
  it('RF-WID-04 connects to the visitor namespace with the token, key and page origin', () => {
    const { fake } = connect({}, 'https://customer.example');

    expect(fake.url).toBe('https://api.relaybird.example/visitor');
    expect(fake.options.auth).toEqual({
      token: 'vt_abc',
      publicKey: PUBLIC_KEY,
      pageOrigin: 'https://customer.example',
    });
    expect(fake.options.withCredentials).toBe(false);
    expect(fake.options.transports).toEqual(['websocket']);
  });

  it('PRIV-03 leaves the page origin out of the handshake when the parent is unknown', () => {
    const { fake } = connect();

    expect(fake.options.auth).toEqual({ token: 'vt_abc', publicKey: PUBLIC_KEY });
  });

  it('RF-WID-04 ready resolves on connect and a later connect asks for a restore', async () => {
    const { socket, fire, wired } = connect();

    fire('connect');
    await expect(socket.ready).resolves.toBeUndefined();
    expect(wired.onReconnect).not.toHaveBeenCalled();

    fire('connect');
    expect(wired.onReconnect).toHaveBeenCalledTimes(1);
  });

  it('RF-WID-04 a refused handshake rejects ready with the server code', async () => {
    const { socket, fire, wired } = connect();
    const refusal = Object.assign(new Error('VISITOR_SESSION_INVALID'), {
      data: { code: 'VISITOR_SESSION_INVALID' },
    });
    const fake = sockets.created.at(-1) as FakeSocket;
    Object.defineProperty(fake, 'active', { value: false });

    fire('connect_error', refusal);

    await expect(socket.ready).rejects.toMatchObject({ code: 'VISITOR_SESSION_INVALID' });
    expect(wired.onRefused).toHaveBeenCalledWith('VISITOR_SESSION_INVALID');
  });

  it('RF-WID-04 a transport error that will be retried is not a refusal', async () => {
    const { socket, fire, wired } = connect();

    fire('connect_error', new Error('xhr poll error'));

    await expect(socket.ready).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    expect(wired.onRefused).not.toHaveBeenCalled();
  });

  it('RF-AI-08 routes the server events and ignores malformed payloads', () => {
    const { fire, wired } = connect();
    const message = visitorMessage();

    fire('message:new', message);
    fire('message:delta', { messageId: 'a1', text: 'part' });
    fire('message:done', message);
    fire('typing', { isTyping: true, by: 'ai' });
    fire('conversation:status', { status: 'waiting' });
    fire('message:new', { id: 1 });
    fire('message:delta', { messageId: 'a1' });
    fire('typing', 'yes');
    fire('conversation:status', { status: 'nope' });

    expect(wired.onMessage).toHaveBeenCalledTimes(1);
    expect(wired.onDelta).toHaveBeenCalledWith('a1', 'part');
    expect(wired.onDone).toHaveBeenCalledWith(message);
    expect(wired.onTyping).toHaveBeenCalledWith(true);
    expect(wired.onStatus).toHaveBeenCalledWith('waiting');
    expect(wired.onDelta).toHaveBeenCalledTimes(1);
    expect(wired.onTyping).toHaveBeenCalledTimes(1);
    expect(wired.onStatus).toHaveBeenCalledTimes(1);
  });

  it('RF-WID-05 sends message:send and resolves with the stored message from the ack', async () => {
    const { socket, fake } = connect();
    const stored = visitorMessage({ id: 'm1', authorType: 'visitor' });

    const sending = socket.send({ content: 'Hi', clientId: 'c1' });
    const [event, payload, ack] = fake.emitted[0] ?? [];
    (ack as (error: Error | null, response: unknown) => void)(null, { ok: true, message: stored });

    expect(event).toBe('message:send');
    expect(payload).toEqual({ content: 'Hi', clientId: 'c1' });
    await expect(sending).resolves.toEqual(stored);
  });

  it('RF-WID-05 an ack with an error code rejects with its retry time', async () => {
    const { socket, fake } = connect();

    const sending = socket.send({ content: 'Hi', clientId: 'c1' });
    const ack = fake.emitted[0]?.[2] as (error: Error | null, response: unknown) => void;
    ack(null, { ok: false, code: 'RATE_LIMITED', retryAfterSeconds: 12 });

    await expect(sending).rejects.toMatchObject({ code: 'RATE_LIMITED', retryAfterSeconds: 12 });
  });

  it('RF-WID-05 a timed out or malformed ack rejects', async () => {
    const { socket, fake } = connect();

    const timedOut = socket.send({ content: 'Hi', clientId: 'c1' });
    const malformed = socket.send({ content: 'Hi', clientId: 'c2' });
    const first = fake.emitted[0]?.[2] as (error: Error | null, response?: unknown) => void;
    const second = fake.emitted[1]?.[2] as (error: Error | null, response?: unknown) => void;
    first(new Error('timeout'));
    second(null, { ok: 'maybe' });

    await expect(timedOut).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    await expect(malformed).rejects.toMatchObject({ code: 'INTERNAL_ERROR' });
  });

  it('RF-WID-04 closing removes the listeners and disconnects', () => {
    const { socket, fake } = connect();

    socket.close();

    expect(fake.removeAllListeners).toHaveBeenCalled();
    expect(fake.disconnect).toHaveBeenCalled();
  });
});
