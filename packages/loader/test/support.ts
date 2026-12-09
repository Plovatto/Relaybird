import { vi } from 'vitest';
import { startLoader, type LoaderRun, type PageLocation } from '../src/loader';
import { configFixture } from './fixtures';

export const RELAYBIRD_ORIGIN = 'https://relaybird.test';
export const API_ORIGIN = 'https://api.relaybird.test';
export const PUBLIC_KEY = 'pk_live_abcdefghijklmnopqrstuvwx';

export const CUSTOMER_PAGE: PageLocation = {
  hostname: 'customer.example',
  host: 'customer.example',
  origin: 'https://customer.example',
  pathname: '/pricing',
};

export function mockConfigResponse(body: unknown, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(
    async () => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response,
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export function mockConfigFailure() {
  const fetchMock = vi.fn<typeof fetch>(async () => {
    throw new TypeError('Failed to fetch');
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw new Error('Expected a value');
  }
  return value;
}

export function createScript(
  attributes: { key?: string; api?: string; src?: string } = {},
): HTMLScriptElement {
  const script = document.createElement('script');
  script.src = attributes.src ?? `${RELAYBIRD_ORIGIN}/widget.js`;
  script.setAttribute('data-key', attributes.key ?? PUBLIC_KEY);
  if (attributes.api) {
    script.setAttribute('data-api', attributes.api);
  }
  return script;
}

export function captureShadowRoots() {
  const roots: ShadowRoot[] = [];
  const original = Element.prototype.attachShadow;
  vi.spyOn(Element.prototype, 'attachShadow').mockImplementation(function (
    this: Element,
    init: ShadowRootInit,
  ) {
    const root = original.call(this, init);
    roots.push(root);
    return root;
  });
  return roots;
}

export interface WidgetDom {
  root: ShadowRoot;
  wrapper: HTMLElement;
  launcher: HTMLButtonElement;
  badge: HTMLElement;
  panel: HTMLElement;
  frame: HTMLIFrameElement | null;
}

export function readDom(roots: ShadowRoot[]): WidgetDom {
  const root = must(roots[0]);
  return {
    root,
    wrapper: must(root.querySelector<HTMLElement>('.r')),
    launcher: must(root.querySelector<HTMLButtonElement>('button.l')),
    badge: must(root.querySelector<HTMLElement>('.b')),
    panel: must(root.querySelector<HTMLElement>('.p')),
    frame: root.querySelector<HTMLIFrameElement>('iframe'),
  };
}

export function messageFrom(
  source: MessageEventSource | null,
  data: unknown,
  origin = RELAYBIRD_ORIGIN,
) {
  window.dispatchEvent(new MessageEvent('message', { data, origin, source }));
}

const runs: LoaderRun[] = [];

export function cleanupWidgets() {
  for (const run of runs.splice(0)) {
    run.destroy();
  }
  document.body.replaceChildren();
}

export async function startWidget(
  options: {
    config?: unknown;
    status?: number;
    failure?: boolean;
    page?: PageLocation;
    script?: HTMLScriptElement;
    beforeReady?: () => void;
  } = {},
) {
  const fetchMock = options.failure
    ? mockConfigFailure()
    : mockConfigResponse(options.config ?? configFixture(), options.status);
  const run = must(startLoader(options.script ?? createScript(), options.page ?? CUSTOMER_PAGE));
  runs.push(run);
  options.beforeReady?.();
  const drawn = await run.ready;
  return { run, drawn, fetchMock };
}
