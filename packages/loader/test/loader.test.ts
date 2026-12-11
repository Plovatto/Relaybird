import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startLoader } from '../src/loader';
import { PROTOCOL_SOURCE } from '../src/protocol';
import { WIDGET_STYLES } from '../src/ui';
import { configFixture } from './fixtures';
import {
  API_ORIGIN,
  CUSTOMER_PAGE,
  PUBLIC_KEY,
  RELAYBIRD_ORIGIN,
  cleanupWidgets,
  captureShadowRoots,
  createScript,
  messageFrom,
  must,
  readDom,
  startWidget,
} from './support';

let roots: ShadowRoot[];

beforeEach(() => {
  roots = captureShadowRoots();
});

afterEach(() => {
  cleanupWidgets();
  document.documentElement.removeAttribute('lang');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const relaybirdMessage = (type: string, fields: Record<string, unknown> = {}) => ({
  source: PROTOCOL_SOURCE,
  type,
  ...fields,
});

async function openedWidget(options: Parameters<typeof startWidget>[0] = {}) {
  await startWidget(options);
  readDom(roots).launcher.click();
  const dom = readDom(roots);
  const frame = must(dom.frame);
  return { dom, frame, frameWindow: must(frame.contentWindow) };
}

describe('widget loader drawing', () => {
  it('RF-WID-01 no iframe exists before the first open', async () => {
    const { drawn } = await startWidget();
    const dom = readDom(roots);
    expect(drawn).toBe(true);
    expect(dom.frame).toBeNull();
    expect(dom.panel.hidden).toBe(true);
    expect(document.querySelectorAll('iframe')).toHaveLength(0);
    expect(must(document.querySelector('relaybird-widget')).shadowRoot).toBeNull();
  });

  it('RF-WID-01 the first click creates the iframe on the Relaybird embed address', async () => {
    const { dom, frame } = await openedWidget();
    expect(dom.panel.hidden).toBe(false);
    expect(frame.getAttribute('src')).toBe(`${RELAYBIRD_ORIGIN}/embed/${PUBLIC_KEY}?locale=en`);
    expect(frame.getAttribute('title')).toBe('Support chat');
    expect(frame.getAttribute('allow')).toBe('');
    const sandbox = frame.getAttribute('sandbox') ?? '';
    expect(sandbox).toContain('allow-scripts');
    expect(sandbox).toContain('allow-same-origin');
    expect(sandbox).toContain('allow-forms');
    expect(sandbox).not.toContain('allow-top-navigation');
    expect(frame.getAttribute('referrerpolicy')).toBe('strict-origin');
  });

  it('RF-WID-01 open, close and toggle drive the panel', async () => {
    await startWidget();
    const api = must(window.Relaybird);
    const { launcher, panel } = readDom(roots);

    api.open();
    expect(panel.hidden).toBe(false);
    expect(launcher.getAttribute('aria-expanded')).toBe('true');

    api.open();
    expect(readDom(roots).root.querySelectorAll('iframe')).toHaveLength(1);

    api.close();
    expect(panel.hidden).toBe(true);
    expect(launcher.getAttribute('aria-expanded')).toBe('false');

    api.toggle();
    expect(panel.hidden).toBe(false);
    api.toggle();
    expect(panel.hidden).toBe(true);

    launcher.click();
    expect(panel.hidden).toBe(false);
    launcher.click();
    expect(panel.hidden).toBe(true);
  });

  it('RF-WID-01 an open requested before the config arrives is applied once it is drawn', async () => {
    await startWidget({ beforeReady: () => must(window.Relaybird).open() });
    expect(readDom(roots).panel.hidden).toBe(false);
    expect(readDom(roots).frame).not.toBeNull();
  });

  it('RF-WID-01 a second script tag does not draw a second widget', async () => {
    await startWidget();
    expect(startLoader(createScript(), CUSTOMER_PAGE)).toBeNull();
    expect(document.querySelectorAll('relaybird-widget')).toHaveLength(1);
  });

  it('RF-WID-01 the global API stays usable and does nothing when nothing is drawn', async () => {
    const { drawn } = await startWidget({ status: 404, config: { code: 'WIDGET_DISABLED' } });
    expect(drawn).toBe(false);
    expect(() => {
      must(window.Relaybird).open();
      must(window.Relaybird).toggle();
      must(window.Relaybird).close();
    }).not.toThrow();
    expect(document.querySelector('relaybird-widget')).toBeNull();
  });

  it('RF-WID-11 the launcher has its label and aria-expanded', async () => {
    await startWidget();
    const { launcher } = readDom(roots);
    expect(launcher.getAttribute('aria-label')).toBe('Chat with us');
    expect(launcher.textContent).toContain('Chat with us');
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
    expect(launcher.getAttribute('type')).toBe('button');
    launcher.click();
    expect(launcher.getAttribute('aria-expanded')).toBe('true');
    launcher.click();
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
  });

  it('RF-WID-11 the launcher shows the configured label', async () => {
    await startWidget({ config: configFixture({ launcherLabel: 'Ask Aria' }) });
    expect(readDom(roots).launcher.getAttribute('aria-label')).toBe('Ask Aria');
  });

  it('RF-WID-10 the default label follows the browser language, then the organization default', async () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr-FR', 'pt-BR']);
    await startWidget();
    expect(readDom(roots).launcher.getAttribute('aria-label')).toBe('Fale conosco');
    expect(readDom(roots).panel.getAttribute('aria-label')).toBe('Chat de suporte');
  });

  it('RF-WID-10 the page language wins over the browser language', async () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
    document.documentElement.lang = 'pt-BR';
    const { dom, frame } = await openedWidget();
    expect(dom.launcher.getAttribute('aria-label')).toBe('Fale conosco');
    expect(dom.panel.getAttribute('aria-label')).toBe('Chat de suporte');
    expect(frame.getAttribute('src')).toBe(`${RELAYBIRD_ORIGIN}/embed/${PUBLIC_KEY}?locale=pt`);
  });

  it('RF-WID-10 an unsupported page language falls back to the browser, then to the organization default', async () => {
    document.documentElement.lang = 'fr';
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['de-DE', 'pt-BR']);
    await startWidget();
    expect(readDom(roots).launcher.getAttribute('aria-label')).toBe('Fale conosco');
    cleanupWidgets();
    roots.length = 0;
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['de-DE']);
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('de-DE');
    await startWidget({ config: configFixture({ defaultLocale: 'pt' }) });
    expect(readDom(roots).launcher.getAttribute('aria-label')).toBe('Fale conosco');
  });

  it('RF-WID-10 changing the page language updates the launcher label and the iframe address', async () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
    const { dom, frame } = await openedWidget();
    expect(dom.launcher.getAttribute('aria-label')).toBe('Chat with us');
    document.documentElement.lang = 'pt';
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(dom.launcher.getAttribute('aria-label')).toBe('Fale conosco');
    expect(dom.panel.getAttribute('aria-label')).toBe('Chat de suporte');
    expect(frame.getAttribute('src')).toBe(`${RELAYBIRD_ORIGIN}/embed/${PUBLIC_KEY}?locale=pt`);
  });

  it('RF-WID-01 the launcher side and color follow the configuration', async () => {
    await startWidget({ config: configFixture({ position: 'left', color: '#ffff00' }) });
    const { wrapper } = readDom(roots);
    expect(wrapper.getAttribute('data-side')).toBe('left');
    expect(wrapper.style.getPropertyValue('--c')).toBe('#ffff00');
    expect(wrapper.style.getPropertyValue('--t')).toBe('#000000');
  });

  it('RF-WID-01 the launcher defaults to the right side with readable text on a dark color', async () => {
    await startWidget({ config: configFixture({ color: '#2563eb' }) });
    const { wrapper } = readDom(roots);
    expect(wrapper.getAttribute('data-side')).toBe('right');
    expect(wrapper.style.getPropertyValue('--t')).toBe('#ffffff');
  });
});

describe('widget loader configuration', () => {
  it('RF-WID-01 reads the configuration from the build-time API origin without credentials', async () => {
    const { fetchMock } = await startWidget();
    const [url, init] = must(fetchMock.mock.calls[0]);
    expect(url).toBe(`${API_ORIGIN}/api/widget/${PUBLIC_KEY}/config`);
    expect(init).toMatchObject({ credentials: 'omit', cache: 'no-store' });
  });

  it('RF-WID-01 a data-api attribute overrides the build-time API origin', async () => {
    const { fetchMock } = await startWidget({
      script: createScript({ api: 'https://api.staging.test/v1/' }),
    });
    expect(must(fetchMock.mock.calls[0])[0]).toBe(
      `https://api.staging.test/api/widget/${PUBLIC_KEY}/config`,
    );
  });

  it('SEG-17 a data-api that is not an http address draws nothing and calls nothing', async () => {
    const { drawn, fetchMock } = await startWidget({
      script: createScript({ api: 'javascript:alert(1)' }),
    });
    expect(drawn).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('SEG-17 a malformed or missing key draws nothing and calls nothing', async () => {
    for (const key of ['', 'pk live', 'pk_live_../../x', 'k'.repeat(65)]) {
      const { drawn, fetchMock } = await startWidget({ script: createScript({ key }) });
      expect(drawn).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
      cleanupWidgets();
    }
  });

  it('RF-WID-01 a script without a usable src draws nothing', async () => {
    const { drawn } = await startWidget({
      script: createScript({ src: 'data:text/javascript,1' }),
    });
    expect(drawn).toBe(false);
  });

  it('RF-WID-01 draws nothing for a disabled key', async () => {
    const { drawn } = await startWidget({ status: 404, config: { code: 'WIDGET_DISABLED' } });
    expect(drawn).toBe(false);
    expect(roots).toHaveLength(0);
    expect(document.querySelector('relaybird-widget')).toBeNull();
  });

  it('RF-WID-01 draws nothing when the configuration request fails', async () => {
    const { drawn } = await startWidget({ failure: true });
    expect(drawn).toBe(false);
    expect(roots).toHaveLength(0);
  });

  it('RF-WID-01 draws nothing for a configuration that does not match the contract', async () => {
    const { drawn } = await startWidget({ config: configFixture({ color: 'blue' }) });
    expect(drawn).toBe(false);
    expect(roots).toHaveLength(0);
  });

  it('RN-19 draws nothing on a host outside the allowed domains', async () => {
    const { drawn } = await startWidget({
      page: { ...CUSTOMER_PAGE, hostname: 'other.example', host: 'other.example' },
    });
    expect(drawn).toBe(false);
    expect(roots).toHaveLength(0);
  });

  it('RN-19 draws nothing when no domain is allowed', async () => {
    const { drawn } = await startWidget({ config: configFixture({ allowedDomains: [] }) });
    expect(drawn).toBe(false);
  });

  it('RN-19 draws on localhost only in test mode', async () => {
    const local = {
      hostname: 'localhost',
      host: 'localhost:3000',
      origin: 'http://localhost:3000',
      pathname: '/',
    };
    const off = await startWidget({ page: local, config: configFixture({ allowedDomains: [] }) });
    expect(off.drawn).toBe(false);
    cleanupWidgets();
    const on = await startWidget({
      page: local,
      config: configFixture({ allowedDomains: [], testMode: true }),
    });
    expect(on.drawn).toBe(true);
  });
});

describe('widget loader messaging', () => {
  it('RF-WID-03 messages from another origin or another window are ignored', async () => {
    const { dom, frameWindow } = await openedWidget();
    const stranger = document.createElement('iframe');
    document.body.append(stranger);

    messageFrom(frameWindow, relaybirdMessage('resize', { mode: 'full' }), 'https://evil.test');
    messageFrom(frameWindow, relaybirdMessage('resize', { mode: 'full' }), 'null');
    messageFrom(stranger.contentWindow, relaybirdMessage('resize', { mode: 'full' }));
    messageFrom(null, relaybirdMessage('resize', { mode: 'full' }));
    expect(dom.panel.dataset.mode).toBeUndefined();

    messageFrom(frameWindow, relaybirdMessage('resize', { mode: 'full' }));
    expect(dom.panel.dataset.mode).toBe('full');
  });

  it('RF-WID-03 messages without the relaybird source or with an unknown type are ignored', async () => {
    const { dom, frameWindow } = await openedWidget();
    const ignored = [
      { type: 'resize', mode: 'full' },
      { source: 'other', type: 'resize', mode: 'full' },
      relaybirdMessage('conversation', { mode: 'full' }),
      relaybirdMessage('resize', { mode: 'huge' }),
      relaybirdMessage('resize'),
      'resize',
      null,
    ];
    for (const data of ignored) {
      messageFrom(frameWindow, data);
    }
    expect(dom.panel.dataset.mode).toBeUndefined();
    expect(dom.panel.hidden).toBe(false);
  });

  it('RF-WID-03 the loader posts to the iframe only with the Relaybird origin', async () => {
    const { frame, frameWindow } = await openedWidget();
    const postMessage = vi.spyOn(frameWindow, 'postMessage').mockImplementation(() => undefined);

    frame.dispatchEvent(new Event('load'));
    messageFrom(frameWindow, relaybirdMessage('ready'));
    readDom(roots).launcher.click();

    const calls = postMessage.mock.calls as unknown as [Record<string, unknown>, string][];
    expect(calls.length).toBeGreaterThanOrEqual(3);
    for (const [, targetOrigin] of calls) {
      expect(targetOrigin).toBe(RELAYBIRD_ORIGIN);
    }
  });

  it('RF-WID-03 init carries the public key and the page address without query or fragment', async () => {
    const { frame, frameWindow } = await openedWidget();
    const postMessage = vi.spyOn(frameWindow, 'postMessage').mockImplementation(() => undefined);

    frame.dispatchEvent(new Event('load'));

    const calls = postMessage.mock.calls as unknown as [Record<string, unknown>, string][];
    expect(calls[0]?.[0]).toEqual({
      source: PROTOCOL_SOURCE,
      type: 'init',
      publicKey: PUBLIC_KEY,
      pageUrl: 'https://customer.example/pricing',
    });
  });

  it('RF-WID-03 ready makes the loader send init again and open while the panel is open', async () => {
    const { frameWindow } = await openedWidget();
    const postMessage = vi.spyOn(frameWindow, 'postMessage').mockImplementation(() => undefined);

    messageFrom(frameWindow, relaybirdMessage('ready'));

    const types = (postMessage.mock.calls as unknown as [{ type: string }, string][]).map(
      ([message]) => message.type,
    );
    expect(types).toEqual(['init', 'open']);
  });

  it('RF-WID-03 the iframe can ask the loader to open the panel', async () => {
    const { dom, frameWindow } = await openedWidget();
    dom.launcher.click();
    expect(dom.panel.hidden).toBe(true);
    messageFrom(frameWindow, relaybirdMessage('open'));
    expect(dom.panel.hidden).toBe(false);
    expect(dom.launcher.getAttribute('aria-expanded')).toBe('true');
  });

  it('RF-WID-03 unread shows a badge with the count and clears on open', async () => {
    const { dom, frameWindow } = await openedWidget();
    dom.launcher.click();
    expect(dom.badge.hidden).toBe(true);

    messageFrom(frameWindow, relaybirdMessage('unread', { count: 3 }));
    expect(dom.badge.hidden).toBe(false);
    expect(dom.badge.textContent).toBe('3');
    expect(dom.launcher.getAttribute('aria-label')).toBe('Chat with us, 3 unread messages');

    messageFrom(frameWindow, relaybirdMessage('unread', { count: 150 }));
    expect(dom.badge.textContent).toBe('99+');

    dom.launcher.click();
    expect(dom.badge.hidden).toBe(true);
    expect(dom.launcher.getAttribute('aria-label')).toBe('Chat with us');

    messageFrom(frameWindow, relaybirdMessage('unread', { count: 2 }));
    expect(dom.badge.hidden).toBe(true);
  });

  it('RF-WID-03 resize switches between the panel and the full screen mode', async () => {
    const { dom, frameWindow } = await openedWidget();
    messageFrom(frameWindow, relaybirdMessage('resize', { mode: 'full' }));
    expect(dom.panel.dataset.mode).toBe('full');
    messageFrom(frameWindow, relaybirdMessage('resize', { mode: 'panel' }));
    expect(dom.panel.dataset.mode).toBe('panel');
  });
});

describe('widget loader focus', () => {
  it('RF-WID-11 close from the iframe hides the panel and returns focus to the launcher', async () => {
    const { dom, frameWindow } = await openedWidget();
    dom.launcher.blur();
    messageFrom(frameWindow, relaybirdMessage('close'));
    expect(dom.panel.hidden).toBe(true);
    expect(dom.launcher.getAttribute('aria-expanded')).toBe('false');
    expect(dom.root.activeElement).toBe(dom.launcher);
  });

  it('RF-WID-11 Escape inside the panel closes it and returns focus to the launcher', async () => {
    const { dom } = await openedWidget();
    dom.launcher.blur();
    dom.panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(dom.panel.hidden).toBe(true);
    expect(dom.root.activeElement).toBe(dom.launcher);
  });

  it('RF-WID-11 closing from the page API leaves the focus where it is', async () => {
    const { dom } = await openedWidget();
    const outside = document.createElement('input');
    document.body.append(outside);
    outside.focus();
    must(window.Relaybird).close();
    expect(dom.panel.hidden).toBe(true);
    expect(document.activeElement).toBe(outside);
  });

  it('RF-WID-11 tabbing past either end of the panel sends the focus back into the iframe', async () => {
    const { dom, frameWindow } = await openedWidget();
    const postMessage = vi.spyOn(frameWindow, 'postMessage').mockImplementation(() => undefined);
    const sentinels = dom.panel.querySelectorAll('.s');
    expect(sentinels).toHaveLength(2);

    for (const sentinel of sentinels) {
      sentinel.dispatchEvent(new FocusEvent('focus'));
    }

    const types = (postMessage.mock.calls as unknown as [{ type: string }, string][]).map(
      ([message]) => message.type,
    );
    expect(types).toEqual(['open', 'open']);
  });

  it('RF-WID-11 the panel is a labelled dialog', async () => {
    await startWidget();
    const { panel } = readDom(roots);
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.getAttribute('aria-label')).toBe('Support chat');
  });
});

const openEvent = () => window.dispatchEvent(new CustomEvent('relaybird:open'));

describe('widget loader open event', () => {
  it('RF-WID-01 a relaybird:open event opens the panel, creates the iframe and moves focus inside', async () => {
    await startWidget();
    openEvent();
    const dom = readDom(roots);
    const frame = must(dom.frame);
    expect(dom.panel.hidden).toBe(false);
    expect(dom.launcher.getAttribute('aria-expanded')).toBe('true');
    expect(dom.root.activeElement).toBe(frame);
  });

  it('RF-WID-01 an event before the configuration resolves opens once it is ready', async () => {
    await startWidget({ beforeReady: openEvent });
    const dom = readDom(roots);
    expect(dom.panel.hidden).toBe(false);
    expect(dom.frame).not.toBeNull();
  });

  it('RF-WID-01 repeated events create no second iframe', async () => {
    await startWidget();
    openEvent();
    openEvent();
    openEvent();
    expect(document.querySelectorAll('iframe')).toHaveLength(0);
    expect(readDom(roots).root.querySelectorAll('iframe')).toHaveLength(1);
  });

  it('RF-WID-01 an event is ignored for a disabled key', async () => {
    const { drawn } = await startWidget({
      status: 404,
      config: { code: 'WIDGET_DISABLED' },
      beforeReady: openEvent,
    });
    openEvent();
    expect(drawn).toBe(false);
    expect(roots).toHaveLength(0);
  });

  it('RN-19 an event is ignored on a host outside the allowed domains', async () => {
    const { drawn } = await startWidget({
      page: { ...CUSTOMER_PAGE, hostname: 'other.example', host: 'other.example' },
      beforeReady: openEvent,
    });
    expect(drawn).toBe(false);
    expect(roots).toHaveLength(0);
  });

  it('RF-WID-01 the panel height never exceeds the viewport on short screens', () => {
    expect(WIDGET_STYLES).toContain('height:min(600px,calc(100vh - 104px))');
    expect(WIDGET_STYLES).toContain('max-height:calc(100dvh - 104px)');
    expect(WIDGET_STYLES.match(/max-height:none/g)).toHaveLength(2);
  });
});
