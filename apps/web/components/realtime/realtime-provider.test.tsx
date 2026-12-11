import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useContext, useEffect } from 'react';
import { SessionProvider, useSession } from '@/components/session/session-context';
import { ApiError } from '@/lib/api/api-error';
import { ME_QUERY_KEY } from '@/lib/api/use-me';
import { RealtimeContext } from '@/lib/realtime/realtime-context';
import { useRealtimeEmit, useRealtimeEvent, useRealtimeStatus } from '@/lib/realtime/use-realtime';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { RealtimeProvider } from './realtime-provider';

type Listener = (...args: unknown[]) => void;

class FakeSocket {
  connected = false;
  listeners = new Map<string, Listener[]>();
  emitted: { event: string; args: unknown[] }[] = [];
  connect = vi.fn(() => undefined);
  disconnect = vi.fn(() => {
    this.connected = false;
  });
  io = { on: vi.fn(), off: vi.fn() };
  timeouts: number[] = [];

  timeout(ms: number) {
    this.timeouts.push(ms);
    return { emit: (event: string, ...args: unknown[]) => this.emit(event, ...args) };
  }

  on(event: string, listener: Listener) {
    this.listeners.set(event, [...(this.listeners.get(event) ?? []), listener]);
    return this;
  }

  removeAllListeners() {
    this.listeners.clear();
    return this;
  }

  emit(event: string, ...args: unknown[]) {
    this.emitted.push({ event, args });
    return this;
  }

  trigger(event: string, ...args: unknown[]) {
    this.listeners.get(event)?.forEach((listener) => listener(...args));
  }

  open() {
    this.connected = true;
    this.trigger('connect');
  }
}

const sockets: FakeSocket[] = [];
const createStaffSocket = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
const navigation = vi.hoisted(() => ({ pathname: '/app/knowledge' }));

vi.mock('@/lib/realtime/socket', () => ({ createStaffSocket }));
vi.mock('@/i18n/navigation', () => ({
  useRouter: () => router,
  usePathname: () => navigation.pathname,
}));

const API_URL = 'http://localhost:3001';

const twoOrgs = buildMe([
  buildMembership('owner', 'org-1', 'Acme'),
  buildMembership('admin', 'org-2', 'Beta'),
]);

function StatusProbe() {
  return <p data-testid="status">{useRealtimeStatus()}</p>;
}

function EventProbe({ onStatus }: Readonly<{ onStatus: (payload: unknown) => void }>) {
  useRealtimeEvent('document:status', onStatus);
  return null;
}

function buildClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

function Tree({
  me,
  client,
  children,
}: Readonly<{ me: typeof twoOrgs; client?: QueryClient; children: ReactNode }>) {
  return (
    <QueryClientProvider client={client ?? defaultClient}>
      <SessionProvider me={me}>
        <RealtimeProvider apiUrl={API_URL}>{children}</RealtimeProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
}

const defaultClient = buildClient();

const joinFrames = (socket: FakeSocket) =>
  socket.emitted.filter((frame) => frame.event === 'org:join');

const framesOf = (socket: FakeSocket, event: string) =>
  socket.emitted.filter((frame) => frame.event === event);

const ackLast = async (socket: FakeSocket, event: string, raw: unknown) => {
  const frames = framesOf(socket, event);
  const callback = frames[frames.length - 1]?.args[1] as (
    error: Error | null,
    raw: unknown,
  ) => void;
  await act(async () => callback(null, raw));
};

const joinOk = (socket: FakeSocket) => ackLast(socket, 'org:join', { ok: true });

function Controls() {
  const realtime = useContext(RealtimeContext);
  const { switchOrganization } = useSession();
  return (
    <>
      <button onClick={() => realtime?.openConversation('conv-1')}>open</button>
      <button onClick={() => realtime?.closeConversation('conv-1')}>close</button>
      <button onClick={() => switchOrganization('org-2')}>to-org-2</button>
      <button onClick={() => switchOrganization('org-1')}>to-org-1</button>
    </>
  );
}

function EmitProbe({
  onReady,
}: Readonly<{ onReady: (api: ReturnType<typeof useRealtimeEmit>) => void }>) {
  const api = useRealtimeEmit();
  useEffect(() => {
    onReady(api);
  }, [api, onReady]);
  return null;
}

describe('RealtimeProvider', () => {
  beforeEach(() => {
    sockets.length = 0;
    window.localStorage.clear();
    defaultClient.clear();
    router.replace.mockReset();
    navigation.pathname = '/app/knowledge';
    createStaffSocket.mockReset();
    createStaffSocket.mockImplementation(() => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket;
    });
  });

  it('RF-DOC-07 connects once and joins the current organization', () => {
    const { rerender } = render(
      <Tree me={twoOrgs}>
        <StatusProbe />
      </Tree>,
    );

    expect(createStaffSocket).toHaveBeenCalledTimes(1);
    expect(createStaffSocket).toHaveBeenCalledWith(API_URL);
    expect(sockets[0]?.connect).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('status')).toHaveTextContent('connecting');

    act(() => sockets[0]?.open());
    rerender(
      <Tree me={twoOrgs}>
        <StatusProbe />
      </Tree>,
    );

    expect(screen.getByTestId('status')).toHaveTextContent('connected');
    expect(createStaffSocket).toHaveBeenCalledTimes(1);
    expect(joinFrames(sockets[0] as FakeSocket)).toEqual([
      { event: 'org:join', args: [{ orgId: 'org-1' }, expect.any(Function)] },
    ]);
  });

  it('RF-DOC-07 joins again after a reconnection', () => {
    render(
      <Tree me={twoOrgs}>
        <StatusProbe />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;

    act(() => socket.open());
    act(() => {
      socket.connected = false;
      socket.trigger('disconnect');
    });
    expect(screen.getByTestId('status')).toHaveTextContent('disconnected');
    act(() => socket.open());

    expect(joinFrames(socket)).toHaveLength(2);
  });

  it('RF-DOC-07 a NOT_FOUND ack leaves the status connected', async () => {
    render(
      <Tree me={twoOrgs}>
        <StatusProbe />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());

    await ackLast(socket, 'org:join', { ok: false, code: 'NOT_FOUND' });

    expect(screen.getByTestId('status')).toHaveTextContent('connected');
  });

  it('RF-DOC-07 switching organization emits a new org:join without reconnecting', () => {
    function Switcher() {
      const { switchOrganization } = useSession();
      return <button onClick={() => switchOrganization('org-2')}>switch</button>;
    }
    render(
      <Tree me={twoOrgs}>
        <Switcher />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());

    fireEvent.click(screen.getByRole('button', { name: 'switch' }));

    expect(createStaffSocket).toHaveBeenCalledTimes(1);
    expect(joinFrames(socket).map((frame) => frame.args[0])).toEqual([
      { orgId: 'org-1' },
      { orgId: 'org-2' },
    ]);
  });

  it('RF-DOC-07 a malformed payload is dropped and a valid one reaches the handler', () => {
    const handler = vi.fn();
    render(
      <Tree me={twoOrgs}>
        <EventProbe onStatus={handler} />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());

    act(() => socket.trigger('document:status', { documentId: 'doc-1' }));
    expect(handler).not.toHaveBeenCalled();

    const valid = { documentId: 'doc-1', status: 'ready', progress: 100, errorCode: null };
    act(() => socket.trigger('document:status', valid));
    expect(handler).toHaveBeenCalledWith(valid);
  });

  it('RF-DOC-07 disconnects when the provider unmounts', () => {
    const { unmount } = render(
      <Tree me={twoOrgs}>
        <StatusProbe />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;

    unmount();

    expect(socket.disconnect).toHaveBeenCalledTimes(1);
  });

  it('RF-HUM-03 emit resolves the parsed ack and uses the requested timeout', async () => {
    let api: ReturnType<typeof useRealtimeEmit> | undefined;
    render(
      <Tree me={twoOrgs}>
        <EmitProbe onReady={(value) => (api = value)} />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());

    const pending = api?.emit('presence:set', { status: 'away' }, { timeoutMs: 250 });
    await ackLast(socket, 'presence:set', { ok: true });

    await expect(pending).resolves.toEqual({ ok: true });
    expect(socket.timeouts).toContain(250);
    expect(framesOf(socket, 'presence:set')[0]?.args[0]).toEqual({ status: 'away' });
  });

  it('RF-HUM-03 emit rejects when the server never answers', async () => {
    let api: ReturnType<typeof useRealtimeEmit> | undefined;
    render(
      <Tree me={twoOrgs}>
        <EmitProbe onReady={(value) => (api = value)} />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());

    const pending = api?.emit('presence:set', { status: 'away' });
    const callback = framesOf(socket, 'presence:set')[0]?.args[1] as (error: Error) => void;
    callback(new Error('operation has timed out'));

    await expect(pending).rejects.toMatchObject({ reason: 'timeout' });
  });

  it('RF-HUM-03 send emits typing without waiting for an ack', () => {
    let api: ReturnType<typeof useRealtimeEmit> | undefined;
    render(
      <Tree me={twoOrgs}>
        <EmitProbe onReady={(value) => (api = value)} />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;

    api?.send('typing', { conversationId: 'conv-1', isTyping: true });
    expect(framesOf(socket, 'typing')).toHaveLength(0);

    act(() => socket.open());
    api?.send('typing', { conversationId: 'conv-1', isTyping: true });

    expect(framesOf(socket, 'typing')).toEqual([
      { event: 'typing', args: [{ conversationId: 'conv-1', isTyping: true }] },
    ]);
  });

  it('RF-HUM-01 opens a conversation after the organization join and again after a reconnect', async () => {
    render(
      <Tree me={twoOrgs}>
        <Controls />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    expect(framesOf(socket, 'conversation:open')).toHaveLength(0);

    await joinOk(socket);
    expect(framesOf(socket, 'conversation:open').map((frame) => frame.args[0])).toEqual([
      { conversationId: 'conv-1' },
    ]);

    act(() => {
      socket.connected = false;
      socket.trigger('disconnect', 'transport close');
    });
    act(() => socket.open());
    await joinOk(socket);

    expect(framesOf(socket, 'conversation:open')).toHaveLength(2);
  });

  it('RF-HUM-01 opens right away when the organization is already joined and leaves on close', async () => {
    render(
      <Tree me={twoOrgs}>
        <Controls />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());
    await joinOk(socket);

    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    expect(framesOf(socket, 'conversation:open')).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'close' }));
    expect(framesOf(socket, 'conversation:leave').map((frame) => frame.args[0])).toEqual([
      { conversationId: 'conv-1' },
    ]);

    act(() => {
      socket.connected = false;
      socket.trigger('disconnect', 'transport close');
    });
    act(() => socket.open());
    await joinOk(socket);
    expect(framesOf(socket, 'conversation:open')).toHaveLength(1);
  });

  it('RF-HUM-01 reopens the conversations of an organization when switching back to it', async () => {
    render(
      <Tree me={twoOrgs}>
        <Controls />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());
    await joinOk(socket);
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    expect(framesOf(socket, 'conversation:open')).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'to-org-2' }));
    await joinOk(socket);
    expect(framesOf(socket, 'conversation:open')).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'to-org-1' }));
    await joinOk(socket);
    expect(framesOf(socket, 'conversation:open')).toHaveLength(2);
  });

  it('RF-ORG-07 member:removed drops the organization queries and leaves the inbox', () => {
    const client = buildClient();
    client.setQueryData(['org-1', 'conversations'], [1]);
    client.setQueryData(['org-2', 'conversations'], [2]);
    client.setQueryDefaults(ME_QUERY_KEY, { queryFn: () => Promise.resolve(twoOrgs) });
    client.setQueryData(ME_QUERY_KEY, twoOrgs);
    const refetch = vi.spyOn(client, 'refetchQueries');
    navigation.pathname = '/app/inbox';
    render(
      <Tree me={twoOrgs} client={client}>
        <StatusProbe />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());

    act(() => socket.trigger('member:removed', { orgId: 'org-1' }));

    expect(client.getQueryData(['org-1', 'conversations'])).toBeUndefined();
    expect(client.getQueryData(['org-2', 'conversations'])).toEqual([2]);
    expect(refetch).toHaveBeenCalledWith({ queryKey: ME_QUERY_KEY });
    expect(router.replace).toHaveBeenCalledWith('/app');
  });

  it('RF-ORG-07 member:removed outside the inbox or for another organization keeps the page', () => {
    render(
      <Tree me={twoOrgs}>
        <StatusProbe />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());

    act(() => socket.trigger('member:removed', { orgId: 'org-1' }));
    navigation.pathname = '/app/inbox';
    act(() => socket.trigger('member:removed', { orgId: 'org-2' }));

    expect(router.replace).not.toHaveBeenCalled();
  });

  it('RF-ORG-07 a server disconnect with a live session reconnects', async () => {
    const client = buildClient();
    client.setQueryDefaults(ME_QUERY_KEY, { queryFn: () => Promise.resolve(twoOrgs) });
    client.setQueryData(ME_QUERY_KEY, twoOrgs);
    render(
      <Tree me={twoOrgs} client={client}>
        <StatusProbe />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());

    await act(async () => {
      socket.connected = false;
      socket.trigger('disconnect', 'io server disconnect');
    });

    expect(screen.getByTestId('status')).toHaveTextContent('disconnected');
    expect(socket.connect).toHaveBeenCalledTimes(2);
  });

  it('RF-ORG-07 a server disconnect with an expired session does not reconnect', async () => {
    const client = buildClient();
    client.setQueryDefaults(ME_QUERY_KEY, {
      queryFn: () => Promise.reject(new ApiError({ status: 401, code: 'UNAUTHENTICATED' })),
    });
    client.setQueryData(ME_QUERY_KEY, twoOrgs);
    render(
      <Tree me={twoOrgs} client={client}>
        <StatusProbe />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());

    await act(async () => {
      socket.connected = false;
      socket.trigger('disconnect', 'io server disconnect');
    });

    expect(socket.connect).toHaveBeenCalledTimes(1);
  });

  it('a client-side disconnect does not refetch the session', async () => {
    const client = buildClient();
    const refetch = vi.spyOn(client, 'refetchQueries');
    render(
      <Tree me={twoOrgs} client={client}>
        <StatusProbe />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());

    await act(async () => {
      socket.connected = false;
      socket.trigger('disconnect', 'transport close');
    });

    expect(refetch).not.toHaveBeenCalled();
  });

  it('RF-DOC-07 document:status keeps reaching subscribers next to the staff events', () => {
    const handler = vi.fn();
    render(
      <Tree me={twoOrgs}>
        <EventProbe onStatus={handler} />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());

    const valid = { documentId: 'doc-1', status: 'ready', progress: 100, errorCode: null };
    act(() => socket.trigger('document:status', valid));
    act(() =>
      socket.trigger('typing', {
        conversationId: 'c',
        isTyping: true,
        by: 'agent',
        membershipId: null,
      }),
    );

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('stays disconnected without an api url', () => {
    render(
      <QueryClientProvider client={defaultClient}>
        <SessionProvider me={twoOrgs}>
          <RealtimeProvider apiUrl={undefined}>
            <StatusProbe />
          </RealtimeProvider>
        </SessionProvider>
      </QueryClientProvider>,
    );

    expect(createStaffSocket).not.toHaveBeenCalled();
    expect(screen.getByTestId('status')).toHaveTextContent('disconnected');
  });
});
