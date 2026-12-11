import {
  isHostAllowed,
  parseConfig,
  type HostLocation,
  type LoaderConfig,
  type WidgetLocale,
} from './config';
import {
  isRelaybirdMessage,
  MAX_PAGE_URL_LENGTH,
  PROTOCOL_SOURCE,
  PUBLIC_KEY_PATTERN,
  type RelaybirdMessage,
} from './protocol';
import { LOADER_TEXT, pickLocale } from './text';
import { buildUi, el, type UiText } from './ui';

declare const RELAYBIRD_API_URL: string;

interface RelaybirdApi {
  open(): void;
  close(): void;
  toggle(): void;
}

declare global {
  interface Window {
    Relaybird?: RelaybirdApi;
  }
}

interface MountedWidget extends RelaybirdApi {
  destroy(): void;
}

export interface PageLocation extends HostLocation {
  origin: string;
  pathname: string;
}

export interface LoaderRun {
  ready: Promise<boolean>;
  destroy(): void;
}

const OPEN_EVENT = 'relaybird:open';
const CONFIG_TIMEOUT_MS = 8000;
const FRAME_SANDBOX =
  'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox';

function parseOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.origin : null;
  } catch {
    return null;
  }
}

async function fetchConfig(apiOrigin: string, key: string): Promise<LoaderConfig | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG_TIMEOUT_MS);
  try {
    const response = await fetch(`${apiOrigin}/api/widget/${encodeURIComponent(key)}/config`, {
      credentials: 'omit',
      cache: 'no-store',
      signal: controller.signal,
    });
    return response.ok ? parseConfig(await response.json()) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function domReady(): Promise<void> {
  if (document.readyState !== 'loading') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    document.addEventListener('DOMContentLoaded', () => resolve(), { once: true });
  });
}

function mountWidget(
  config: LoaderConfig,
  key: string,
  origin: string,
  page: PageLocation,
): MountedWidget {
  const currentLocale = () =>
    pickLocale(
      [document.documentElement.lang, ...navigator.languages, navigator.language],
      config.defaultLocale,
    );
  const textFor = (locale: WidgetLocale): UiText => {
    const text = LOADER_TEXT[locale];
    return {
      label: config.launcherLabel ?? text.launcherLabel,
      panelTitle: text.panelTitle,
      unread: text.unread,
    };
  };
  const frameUrl = (locale: WidgetLocale) =>
    `${origin}/embed/${encodeURIComponent(key)}?locale=${locale}`;
  let locale = currentLocale();
  const ui = buildUi(config, textFor(locale));
  let frame: HTMLIFrameElement | null = null;
  let isOpen = false;

  const send = (message: RelaybirdMessage) => {
    frame?.contentWindow?.postMessage(message, origin);
  };
  const sendInit = () => {
    send({
      source: PROTOCOL_SOURCE,
      type: 'init',
      publicKey: key,
      pageUrl: `${page.origin}${page.pathname}`.slice(0, MAX_PAGE_URL_LENGTH),
    });
  };
  const sendOpen = () => {
    send({ source: PROTOCOL_SOURCE, type: 'open' });
  };

  const ensureFrame = (): HTMLIFrameElement => {
    if (!frame) {
      frame = el('iframe', {
        src: frameUrl(locale),
        title: textFor(locale).panelTitle,
        allow: '',
        sandbox: FRAME_SANDBOX,
        referrerpolicy: 'strict-origin',
      });
      frame.addEventListener('load', sendInit);
      ui.addFrame(frame);
    }
    return frame;
  };

  const open = () => {
    if (isOpen) {
      return;
    }
    isOpen = true;
    const target = ensureFrame();
    ui.panel.hidden = false;
    ui.launcher.setAttribute('aria-expanded', 'true');
    ui.setUnread(0);
    target.focus();
    sendOpen();
  };

  const closePanel = (returnFocus: boolean) => {
    if (!isOpen) {
      return;
    }
    const hadFocus = document.activeElement === ui.host;
    isOpen = false;
    ui.panel.hidden = true;
    ui.launcher.setAttribute('aria-expanded', 'false');
    send({ source: PROTOCOL_SOURCE, type: 'close' });
    if (returnFocus || hadFocus) {
      ui.launcher.focus();
    }
  };

  const onMessage = (event: MessageEvent) => {
    const target = frame?.contentWindow;
    if (!target || event.source !== target || event.origin !== origin) {
      return;
    }
    const message: unknown = event.data;
    if (!isRelaybirdMessage(message)) {
      return;
    }
    switch (message.type) {
      case 'ready':
        sendInit();
        if (isOpen) {
          sendOpen();
        }
        break;
      case 'open':
        open();
        break;
      case 'close':
        closePanel(true);
        break;
      case 'unread':
        if (!isOpen) {
          ui.setUnread(message.count);
        }
        break;
      case 'resize':
        ui.panel.dataset.mode = message.mode;
        break;
      case 'init':
        break;
    }
  };

  ui.launcher.addEventListener('click', () => (isOpen ? closePanel(false) : open()));
  ui.panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closePanel(true);
    }
  });
  for (const sentinel of ui.sentinels) {
    sentinel.addEventListener('focus', () => {
      frame?.focus();
      sendOpen();
    });
  }
  const onLanguageChange = () => {
    const next = currentLocale();
    if (next === locale) {
      return;
    }
    locale = next;
    const text = textFor(next);
    ui.setText(text);
    if (frame) {
      frame.title = text.panelTitle;
      frame.src = frameUrl(next);
    }
  };
  const observer = new MutationObserver(onLanguageChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  window.addEventListener('message', onMessage);
  document.body.append(ui.host);

  return {
    open,
    close: () => closePanel(false),
    toggle: () => (isOpen ? closePanel(false) : open()),
    destroy() {
      observer.disconnect();
      window.removeEventListener('message', onMessage);
      ui.host.remove();
    },
  };
}

async function boot(script: HTMLScriptElement, page: PageLocation): Promise<MountedWidget | null> {
  const key = script.getAttribute('data-key') ?? '';
  const origin = parseOrigin(script.src);
  const apiOrigin = parseOrigin(script.getAttribute('data-api') || RELAYBIRD_API_URL);
  if (!PUBLIC_KEY_PATTERN.test(key) || !origin || !apiOrigin) {
    return null;
  }
  const config = await fetchConfig(apiOrigin, key);
  if (!config || !isHostAllowed(page, config)) {
    return null;
  }
  await domReady();
  return mountWidget(config, key, origin, page);
}

export function startLoader(
  script: HTMLScriptElement,
  page: PageLocation = location,
): LoaderRun | null {
  if (window.Relaybird) {
    return null;
  }
  let widget: MountedWidget | null = null;
  let wantsOpen: boolean | null = null;
  const api: RelaybirdApi = Object.freeze({
    open() {
      if (widget) {
        widget.open();
      } else {
        wantsOpen = true;
      }
    },
    close() {
      if (widget) {
        widget.close();
      } else {
        wantsOpen = false;
      }
    },
    toggle() {
      if (widget) {
        widget.toggle();
      } else {
        wantsOpen = !wantsOpen;
      }
    },
  });
  window.Relaybird = api;
  const onOpenEvent = () => api.open();
  window.addEventListener(OPEN_EVENT, onOpenEvent);

  const ready = boot(script, page).then((mounted) => {
    widget = mounted;
    if (mounted && wantsOpen) {
      mounted.open();
    }
    return mounted !== null;
  });

  return {
    ready,
    destroy() {
      window.removeEventListener(OPEN_EVENT, onOpenEvent);
      widget?.destroy();
      widget = null;
      if (window.Relaybird === api) {
        delete window.Relaybird;
      }
    },
  };
}

export function findScript(doc: Document): HTMLScriptElement | null {
  const current = doc.currentScript;
  if (current instanceof HTMLScriptElement) {
    return current;
  }
  return doc.querySelector<HTMLScriptElement>('script[data-key][src*="widget.js"]');
}
