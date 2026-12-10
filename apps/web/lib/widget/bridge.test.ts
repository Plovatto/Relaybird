import fc from 'fast-check';
import { PUBLIC_KEY, embedConfig } from '@/test-utils/widget-fixture';
import { createBridge, isParentOriginAllowed, resizeModeFor } from './bridge';

const PARENT_ORIGIN = 'https://customer.example';

const config = embedConfig({ allowedDomains: ['customer.example', '*.shop.example'] });

function setup() {
  const parent = { postMessage: vi.fn<(message: unknown, targetOrigin: string) => void>() };
  const handlers = { onInit: vi.fn(), onOpen: vi.fn(), onClose: vi.fn() };
  const bridge = createBridge({ parent, config, publicKey: PUBLIC_KEY, handlers });
  const receive = (data: unknown, origin = PARENT_ORIGIN, source: unknown = parent) => {
    bridge.handleMessage({ source, origin, data });
  };
  const init = (origin = PARENT_ORIGIN) => {
    receive(
      { source: 'relaybird', type: 'init', publicKey: PUBLIC_KEY, pageUrl: `${origin}/pricing` },
      origin,
    );
  };
  return { parent, handlers, bridge, receive, init };
}

describe('isParentOriginAllowed', () => {
  it('RF-WID-03 accepts the allowed hosts and their subdomains', () => {
    expect(isParentOriginAllowed('https://customer.example', config)).toBe(true);
    expect(isParentOriginAllowed('https://www.shop.example', config)).toBe(true);
  });

  it('RF-WID-03 rejects other hosts, lookalikes and malformed origins', () => {
    expect(isParentOriginAllowed('https://evil.example', config)).toBe(false);
    expect(isParentOriginAllowed('https://customer.example.evil.example', config)).toBe(false);
    expect(isParentOriginAllowed('https://shop.example', config)).toBe(false);
    expect(isParentOriginAllowed('null', config)).toBe(false);
    expect(isParentOriginAllowed('', config)).toBe(false);
    expect(isParentOriginAllowed('https://customer.example/path', config)).toBe(false);
    expect(isParentOriginAllowed('javascript://customer.example', config)).toBe(false);
    expect(isParentOriginAllowed('https://user@customer.example', config)).toBe(false);
  });

  it('SEG-07 localhost is allowed only in test mode', () => {
    expect(isParentOriginAllowed('http://localhost:5173', config)).toBe(false);
    expect(isParentOriginAllowed('http://localhost:5173', embedConfig({ testMode: true }))).toBe(
      true,
    );
    expect(isParentOriginAllowed('http://127.0.0.1:8080', embedConfig({ testMode: true }))).toBe(
      true,
    );
  });
});

describe('resizeModeFor', () => {
  it('RF-WID-11 goes full screen below 480 px and panel from 480 px', () => {
    expect(resizeModeFor(375)).toBe('full');
    expect(resizeModeFor(479)).toBe('full');
    expect(resizeModeFor(480)).toBe('panel');
    expect(resizeModeFor(1280)).toBe('panel');
  });
});

describe('embed bridge', () => {
  it('RF-WID-03 the bridge ignores messages from other windows', () => {
    const { handlers, receive, bridge } = setup();

    receive(
      { source: 'relaybird', type: 'init', publicKey: PUBLIC_KEY, pageUrl: 'https://a.test/' },
      PARENT_ORIGIN,
      { postMessage: vi.fn() },
    );

    expect(handlers.onInit).not.toHaveBeenCalled();
    expect(bridge.parentOrigin).toBeNull();
  });

  it('RF-WID-03 the bridge ignores hosts outside the allowed domains', () => {
    const { handlers, init, bridge } = setup();

    init('https://evil.example');

    expect(handlers.onInit).not.toHaveBeenCalled();
    expect(bridge.parentOrigin).toBeNull();
  });

  it('RF-WID-03 messages without the relaybird source or with an unknown type are ignored', () => {
    const { handlers, receive, bridge } = setup();

    receive({ type: 'init', publicKey: PUBLIC_KEY, pageUrl: 'https://a.test/' });
    receive({ source: 'other', type: 'init', publicKey: PUBLIC_KEY, pageUrl: 'https://a.test/' });
    receive({ source: 'relaybird', type: 'teleport' });
    receive({ source: 'relaybird', type: 'init', publicKey: PUBLIC_KEY });
    receive('relaybird');
    receive(null);

    expect(handlers.onInit).not.toHaveBeenCalled();
    expect(bridge.parentOrigin).toBeNull();
  });

  it('RF-WID-03 init from an allowed parent stores the verified origin', () => {
    const { handlers, init, bridge } = setup();

    init();

    expect(bridge.parentOrigin).toBe(PARENT_ORIGIN);
    expect(handlers.onInit).toHaveBeenCalledWith({
      origin: PARENT_ORIGIN,
      pageUrl: `${PARENT_ORIGIN}/pricing`,
    });
  });

  it('RF-WID-03 init for another public key is ignored', () => {
    const { handlers, receive, bridge } = setup();

    receive({
      source: 'relaybird',
      type: 'init',
      publicKey: 'pk_live_someoneelse',
      pageUrl: 'https://customer.example/',
    });

    expect(handlers.onInit).not.toHaveBeenCalled();
    expect(bridge.parentOrigin).toBeNull();
  });

  it('SEG-07 after init another allowed origin cannot take over the bridge', () => {
    const { handlers, init, receive, bridge } = setup();
    init();
    handlers.onInit.mockClear();

    init('https://www.shop.example');
    receive({ source: 'relaybird', type: 'open' }, 'https://www.shop.example');

    expect(bridge.parentOrigin).toBe(PARENT_ORIGIN);
    expect(handlers.onInit).not.toHaveBeenCalled();
    expect(handlers.onOpen).not.toHaveBeenCalled();
  });

  it('RF-WID-03 the loader can send init again on every ready', () => {
    const { handlers, init } = setup();

    init();
    init();

    expect(handlers.onInit).toHaveBeenCalledTimes(2);
  });

  it('RF-WID-11 open and close are ignored before init and delivered after it', () => {
    const { handlers, init, receive } = setup();

    receive({ source: 'relaybird', type: 'open' });
    receive({ source: 'relaybird', type: 'close' });
    expect(handlers.onOpen).not.toHaveBeenCalled();
    expect(handlers.onClose).not.toHaveBeenCalled();

    init();
    receive({ source: 'relaybird', type: 'open' });
    receive({ source: 'relaybird', type: 'close' });

    expect(handlers.onOpen).toHaveBeenCalledTimes(1);
    expect(handlers.onClose).toHaveBeenCalledTimes(1);
  });

  it('RF-WID-03 ready, unread and resize from the page are not acted on', () => {
    const { handlers, init, receive } = setup();
    init();

    receive({ source: 'relaybird', type: 'ready' });
    receive({ source: 'relaybird', type: 'unread', count: 3 });
    receive({ source: 'relaybird', type: 'resize', mode: 'full' });

    expect(handlers.onOpen).not.toHaveBeenCalled();
    expect(handlers.onClose).not.toHaveBeenCalled();
  });

  it('RF-WID-03 the bridge posts only to the verified origin, never to *', () => {
    const { parent, init, bridge } = setup();

    expect(bridge.sendClose()).toBe(false);
    expect(parent.postMessage).not.toHaveBeenCalled();

    init();
    expect(bridge.sendClose()).toBe(true);
    expect(bridge.sendUnread(2)).toBe(true);
    expect(bridge.sendResize('full')).toBe(true);

    expect(parent.postMessage.mock.calls).toEqual([
      [{ source: 'relaybird', type: 'close' }, PARENT_ORIGIN],
      [{ source: 'relaybird', type: 'unread', count: 2 }, PARENT_ORIGIN],
      [{ source: 'relaybird', type: 'resize', mode: 'full' }, PARENT_ORIGIN],
    ]);
  });

  it('RF-WID-03 ready goes only to candidate origins that are allowed', () => {
    const { parent, bridge } = setup();

    bridge.announceReady(['https://evil.example', PARENT_ORIGIN, PARENT_ORIGIN, 'null']);

    expect(parent.postMessage.mock.calls).toEqual([
      [{ source: 'relaybird', type: 'ready' }, PARENT_ORIGIN],
    ]);
  });

  it('RF-WID-03 ready is not sent when no candidate origin is known', () => {
    const { parent, bridge } = setup();

    bridge.announceReady([]);

    expect(parent.postMessage).not.toHaveBeenCalled();
  });

  it('RF-WID-03 after init ready goes to the verified origin only', () => {
    const { parent, init, bridge } = setup();
    init();

    bridge.announceReady(['https://www.shop.example']);

    expect(parent.postMessage.mock.calls).toEqual([
      [{ source: 'relaybird', type: 'ready' }, PARENT_ORIGIN],
    ]);
  });

  it('RF-WID-03 a page that is not framed never sends or accepts anything', () => {
    const handlers = { onInit: vi.fn() };
    const bridge = createBridge({ parent: null, config, publicKey: PUBLIC_KEY, handlers });

    bridge.handleMessage({
      source: null,
      origin: PARENT_ORIGIN,
      data: {
        source: 'relaybird',
        type: 'init',
        publicKey: PUBLIC_KEY,
        pageUrl: 'https://a.test/',
      },
    });
    bridge.announceReady([PARENT_ORIGIN]);

    expect(handlers.onInit).not.toHaveBeenCalled();
    expect(bridge.sendClose()).toBe(false);
  });

  it('RF-WID-03 property: arbitrary origins and data never post to *', () => {
    fc.assert(
      fc.property(fc.string(), fc.anything(), (origin, data) => {
        const { parent, receive, bridge } = setup();

        receive(data, origin);
        bridge.sendClose();
        bridge.announceReady([origin]);

        for (const [, targetOrigin] of parent.postMessage.mock.calls) {
          expect(targetOrigin).not.toBe('*');
        }
      }),
    );
  });
});
