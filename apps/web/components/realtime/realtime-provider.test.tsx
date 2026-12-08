import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { SessionProvider, useSession } from '@/components/session/session-context';
import { useRealtimeEvent, useRealtimeStatus } from '@/lib/realtime/use-realtime';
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

vi.mock('@/lib/realtime/socket', () => ({ createStaffSocket }));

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

function Tree({ me, children }: Readonly<{ me: typeof twoOrgs; children: ReactNode }>) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <SessionProvider me={me}>
        <RealtimeProvider apiUrl={API_URL}>{children}</RealtimeProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
}

const joinFrames = (socket: FakeSocket) =>
  socket.emitted.filter((frame) => frame.event === 'org:join');

describe('RealtimeProvider', () => {
  beforeEach(() => {
    sockets.length = 0;
    window.localStorage.clear();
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

  it('RF-DOC-07 a NOT_FOUND ack leaves the status connected', () => {
    render(
      <Tree me={twoOrgs}>
        <StatusProbe />
      </Tree>,
    );
    const socket = sockets[0] as FakeSocket;
    act(() => socket.open());
    const ack = joinFrames(socket)[0]?.args[1] as (value: unknown) => void;

    act(() => ack({ ok: false, code: 'NOT_FOUND' }));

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

  it('stays disconnected without an api url', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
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
