import { embedConfig, PUBLIC_KEY } from '@relaybird/embed/test-fixtures';
import { NONCE_HEADER } from '@/lib/security/nonce';
import { EMBED_CONFIG_HEADER, encodeForwardedConfig } from '@/lib/widget/forwarded-config';
import { GET } from './route';

const NONCE = 'bm9uY2U=';

function embedRequest(headers: Record<string, string>, publicKey = PUBLIC_KEY, query = '') {
  return GET(new Request(`http://localhost:3000/embed/${publicKey}${query}`, { headers }), {
    params: Promise.resolve({ publicKey }),
  });
}

function forwardedHeaders(acceptLanguage = 'en-US') {
  return {
    [NONCE_HEADER]: NONCE,
    [EMBED_CONFIG_HEADER]: encodeForwardedConfig({ publicKey: PUBLIC_KEY, config: embedConfig() }),
    'accept-language': acceptLanguage,
  };
}

describe('GET /embed/[publicKey]', () => {
  it('RF-WID-02 answers the panel document with the nonce the proxy set', async () => {
    const response = await embedRequest(forwardedHeaders());
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(html).toContain(`<script type="module" src="/embed.js" nonce="${NONCE}"></script>`);
    expect(html).toContain('"assistantName":"Aria"');
  });

  it('RF-WID-04 hands the public API address to the panel from the build configuration', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.relaybird.example/path');

    const html = await (await embedRequest(forwardedHeaders())).text();

    expect(html).toContain('"apiUrl":"https://api.relaybird.example"');
    vi.unstubAllEnvs();
  });

  it('RF-WID-04 leaves the API address out when the build configuration has none', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');

    const html = await (await embedRequest(forwardedHeaders())).text();

    expect(html).not.toContain('apiUrl');
    vi.unstubAllEnvs();
  });

  it('PRIV-03 the response is private, not indexed and sets no cookie', async () => {
    const response = await embedRequest(forwardedHeaders());

    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it('RF-WID-10 Accept-Language picks the document language', async () => {
    const html = await (await embedRequest(forwardedHeaders('pt-BR,pt;q=0.9'))).text();

    expect(html).toContain('<html lang="pt-BR">');
  });

  it('RF-WID-10 the locale query picks the document language and an invalid value is ignored', async () => {
    const picked = await (
      await embedRequest(forwardedHeaders('en-US'), PUBLIC_KEY, '?locale=pt')
    ).text();
    const ignored = await (
      await embedRequest(forwardedHeaders('en-US'), PUBLIC_KEY, '?locale=xx')
    ).text();

    expect(picked).toContain('<html lang="pt-BR">');
    expect(ignored).toContain('<html lang="en">');
  });

  it('RN-19 renders the unavailable page without a forwarded config', async () => {
    const html = await (await embedRequest({ [NONCE_HEADER]: NONCE })).text();

    expect(html).toContain('<h1>Chat unavailable</h1>');
    expect(html).not.toContain('/embed.js');
  });

  it('SEG-07 a forwarded config for another key renders the unavailable page', async () => {
    const html = await (await embedRequest(forwardedHeaders(), 'pk_live_anotherkey')).text();

    expect(html).toContain('<h1>Chat unavailable</h1>');
    expect(html).not.toContain('"assistantName"');
  });
});
