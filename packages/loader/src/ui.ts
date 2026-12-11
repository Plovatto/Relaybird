import type { LoaderConfig } from './config';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_BADGE_COUNT = 99;
const LUMINANCE_CROSSOVER = 0.179;

export const LAUNCHER_ICON_PATH = 'M4 4h16v12H8l-4 4z';

export const WIDGET_STYLES = `
:host{all:initial}
[hidden]{display:none!important}
.r{position:fixed;right:20px;bottom:20px;z-index:2147483000;display:flex;flex-direction:column-reverse;align-items:flex-end;gap:12px;font:600 15px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif}
.r[data-side=left]{right:auto;left:20px;align-items:flex-start}
.l{display:flex;align-items:center;gap:8px;padding:12px 18px;border:0;border-radius:999px;background:var(--c);color:var(--t);font:inherit;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.25)}
.l:focus-visible{outline:3px solid var(--t);outline-offset:2px;box-shadow:0 0 0 6px var(--c)}
.l svg{width:20px;height:20px;fill:currentColor}
.b{min-width:20px;padding:2px 6px;border-radius:999px;background:var(--t);color:var(--c);font-size:12px;text-align:center}
.p{position:relative;width:380px;height:min(600px,calc(100vh - 104px));max-height:calc(100dvh - 104px);border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 8px 32px rgba(0,0,0,.3)}
.p iframe{display:block;width:100%;height:100%;border:0}
.p[data-mode=full]{position:fixed;inset:0;width:auto;height:auto;max-height:none;border-radius:0}
@media(max-width:479px){.p{position:fixed;inset:0;width:auto;height:auto;max-height:none;border-radius:0}}
.s{position:absolute;width:1px;height:1px;opacity:0;outline:0}
@media(prefers-color-scheme:dark){.p{background:#18181b}}
@media(prefers-reduced-motion:no-preference){.p{animation:i .18s ease-out}@keyframes i{from{opacity:0;transform:translateY(8px)}}}
`;

type Child = Node | string;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string>,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

function icon(): SVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', LAUNCHER_ICON_PATH);
  svg.append(path);
  return svg;
}

function channel(hex: string, start: number): number {
  const value = parseInt(hex.slice(start, start + 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function readableOn(hex: string): string {
  const luminance = 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
  return luminance > LUMINANCE_CROSSOVER ? '#000000' : '#ffffff';
}

export function applyStyles(root: ShadowRoot, ...styles: string[]): void {
  if (
    'adoptedStyleSheets' in root &&
    typeof CSSStyleSheet !== 'undefined' &&
    'replaceSync' in CSSStyleSheet.prototype
  ) {
    root.adoptedStyleSheets = styles.map((css) => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      return sheet;
    });
    return;
  }
  root.append(...styles.map((css) => el('style', {}, css)));
}

export interface WidgetUi {
  host: HTMLElement;
  launcher: HTMLButtonElement;
  panel: HTMLElement;
  sentinels: [HTMLElement, HTMLElement];
  addFrame(frame: HTMLIFrameElement): void;
  setUnread(count: number): void;
  setText(text: UiText): void;
}

export interface UiText {
  label: string;
  panelTitle: string;
  unread: string;
}

export function buildUi(config: LoaderConfig, initialText: UiText): WidgetUi {
  let { label, panelTitle, unread } = initialText;
  let count = 0;
  const host = document.createElement('relaybird-widget');
  const root = host.attachShadow({ mode: 'closed' });
  applyStyles(root, WIDGET_STYLES);

  const badge = el('span', { class: 'b', hidden: '', 'aria-hidden': 'true' });
  const labelNode = el('span', {}, label);
  const launcher = el(
    'button',
    { type: 'button', class: 'l', 'aria-expanded': 'false', 'aria-label': label },
    icon(),
    labelNode,
    badge,
  );
  const sentinels: [HTMLElement, HTMLElement] = [
    el('div', { class: 's', tabindex: '0' }),
    el('div', { class: 's', tabindex: '0' }),
  ];
  const panel = el(
    'div',
    { class: 'p', role: 'dialog', 'aria-label': panelTitle, hidden: '' },
    sentinels[0],
    sentinels[1],
  );
  const refreshLabel = () => {
    launcher.setAttribute('aria-label', count === 0 ? label : `${label}, ${count} ${unread}`);
  };
  const wrapper = el('div', { class: 'r', 'data-side': config.position }, launcher, panel);
  wrapper.style.setProperty('--c', config.color);
  wrapper.style.setProperty('--t', readableOn(config.color));
  root.append(wrapper);

  return {
    host,
    launcher,
    panel,
    sentinels,
    addFrame(frame) {
      panel.insertBefore(frame, sentinels[1]);
    },
    setUnread(next) {
      count = next;
      badge.hidden = count === 0;
      badge.textContent = count > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : String(count);
      refreshLabel();
    },
    setText(text) {
      ({ label, panelTitle, unread } = text);
      labelNode.textContent = label;
      panel.setAttribute('aria-label', panelTitle);
      refreshLabel();
    },
  };
}
