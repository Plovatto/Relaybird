import {
  EMBED_BOOTSTRAP_ID,
  EMBED_ROOT_ID,
  EMBED_SCRIPT_PATH,
  EMBED_STYLESHEET_PATH,
  serializeEmbedBootstrap,
} from '@relaybird/embed/bootstrap';
import { HTML_LANG, WIDGET_DICTIONARY } from '@relaybird/embed/dictionary';
import { accentStyles, type EmbedView } from './embed-view';

type EmbedDocumentInput = EmbedView &
  Readonly<{
    publicKey: string;
    nonce: string | undefined;
    siteUrl: string | undefined;
    apiUrl?: string | undefined;
  }>;

const HTML_ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}

export function renderEmbedDocument({
  config,
  locale,
  publicKey,
  nonce,
  siteUrl,
  apiUrl,
}: EmbedDocumentInput): string {
  const dictionary = WIDGET_DICTIONARY[locale];
  const nonceAttribute = nonce ? ` nonce="${escapeHtml(nonce)}"` : '';
  const head = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="color-scheme" content="light dark">',
    '<meta name="robots" content="noindex, nofollow">',
    `<title>${escapeHtml(dictionary.title)}</title>`,
    `<link rel="stylesheet" href="${EMBED_STYLESHEET_PATH}"${nonceAttribute}>`,
  ];
  let body = `<main class="rb-unavailable"><h1>${escapeHtml(dictionary.unavailableTitle)}</h1><p>${escapeHtml(dictionary.unavailableText)}</p></main>`;

  if (config) {
    const bootstrap = serializeEmbedBootstrap({ publicKey, locale, siteUrl, apiUrl, config });
    head.push(
      `<style${nonceAttribute}>${accentStyles(config.color)}</style>`,
      `<script type="module" src="${EMBED_SCRIPT_PATH}"${nonceAttribute}></script>`,
    );
    body = `<main id="${EMBED_ROOT_ID}"></main><script type="application/json" id="${EMBED_BOOTSTRAP_ID}"${nonceAttribute}>${bootstrap}</script>`;
  }

  return `<!doctype html><html lang="${HTML_LANG[locale]}"><head>${head.join('')}</head><body>${body}</body></html>`;
}
