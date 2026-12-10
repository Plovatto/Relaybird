import { EMBED_BOOTSTRAP_ID, EMBED_ROOT_ID, parseEmbedBootstrap } from '@relaybird/embed/bootstrap';
import { embedConfig, PUBLIC_KEY } from '@relaybird/embed/test-fixtures';
import { renderEmbedDocument } from './embed-document';

const NONCE = 'bm9uY2U=';

function documentFor(overrides: Partial<Parameters<typeof renderEmbedDocument>[0]> = {}) {
  return renderEmbedDocument({
    config: embedConfig(),
    locale: 'en',
    publicKey: PUBLIC_KEY,
    nonce: NONCE,
    siteUrl: 'https://relaybird.example',
    apiUrl: 'https://api.relaybird.example',
    ...overrides,
  });
}

function bootstrapText(html: string): string | undefined {
  const opening = `<script type="application/json" id="${EMBED_BOOTSTRAP_ID}" nonce="${NONCE}">`;
  const start = html.indexOf(opening);
  if (start === -1) {
    return undefined;
  }
  const from = start + opening.length;
  return html.slice(from, html.indexOf('</script>', from));
}

describe('renderEmbedDocument', () => {
  it('RNF-06 loads only the embed stylesheet and module script, both with the nonce', () => {
    const html = documentFor();

    expect(html).toContain(`<link rel="stylesheet" href="/embed.css" nonce="${NONCE}">`);
    expect(html).toContain(`<script type="module" src="/embed.js" nonce="${NONCE}"></script>`);
    expect(html.match(/<script[^>]*\ssrc=/g)).toHaveLength(1);
    expect(html).not.toContain('/_next/');
  });

  it('RF-WID-02 embeds the validated config for the panel in nonced JSON', () => {
    const html = documentFor({ locale: 'pt' });

    expect(html).toContain(`<main id="${EMBED_ROOT_ID}"></main>`);
    expect(parseEmbedBootstrap(bootstrapText(html))).toEqual({
      publicKey: PUBLIC_KEY,
      locale: 'pt',
      siteUrl: 'https://relaybird.example',
      apiUrl: 'https://api.relaybird.example',
      config: embedConfig(),
    });
  });

  it('SEG-06 organization text cannot break out of the JSON script', () => {
    const html = documentFor({
      config: embedConfig({ assistantName: '</script><script>alert(1)</script>' }),
    });

    expect(html).not.toContain('<script>alert(1)');
    expect(parseEmbedBootstrap(bootstrapText(html))?.config.assistantName).toBe(
      '</script><script>alert(1)</script>',
    );
  });

  it('RNF-07 sets the accent color in a nonced style element', () => {
    const html = documentFor({ config: embedConfig({ color: '#ffff00' }) });

    expect(html).toContain(
      `<style nonce="${NONCE}">:root{--widget-accent:#ffff00;--widget-accent-foreground:#111827}</style>`,
    );
  });

  it('RF-WID-10 sets the html lang and the title in the chosen locale', () => {
    expect(documentFor({ locale: 'pt' })).toContain('<html lang="pt-BR">');
    expect(documentFor({ locale: 'pt' })).toContain('<title>Chat de suporte</title>');
    expect(documentFor({ locale: 'en' })).toContain('<html lang="en">');
    expect(documentFor({ locale: 'en' })).toContain('<title>Support chat</title>');
  });

  it('SEG-07 asks search engines not to index the embed', () => {
    expect(documentFor()).toContain('<meta name="robots" content="noindex, nofollow">');
  });

  it('RN-19 an unknown key renders the unavailable page with no script and no action', () => {
    const html = documentFor({ config: null, locale: 'pt' });

    expect(html).toContain('<h1>Chat indisponível</h1>');
    expect(html).toContain('<p>Este chat não está disponível no momento.</p>');
    expect(html).not.toContain('<script');
    expect(html).not.toMatch(/<(button|textarea|form|a)\b/);
  });
});
