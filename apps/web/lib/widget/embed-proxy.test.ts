import { NextRequest } from 'next/server';
import {
  apiWidgetConfig,
  embedConfig,
  PUBLIC_KEY,
  type PublicWidgetConfig,
} from '@relaybird/embed/test-fixtures';
import { handleEmbedRequest, isEmbedPath } from './embed-proxy';
import {
  decodeForwardedConfig,
  EMBED_CONFIG_HEADER,
  encodeForwardedConfig,
} from './forwarded-config';

const FORWARDED_REQUEST_HEADER = `x-middleware-request-${EMBED_CONFIG_HEADER}`;

const fetchMock = vi.fn<typeof fetch>();

function embedRequest(path = `/embed/${PUBLIC_KEY}`, headers: Record<string, string> = {}) {
  return new NextRequest(`http://localhost:3000${path}`, { headers });
}

function apiReturns(config: PublicWidgetConfig) {
  fetchMock.mockResolvedValue(Response.json(config));
}

function directive(response: Response, name: string) {
  const csp = response.headers.get('content-security-policy') ?? '';
  return csp.split('; ').find((part) => part.startsWith(`${name} `) || part === name);
}

function forwardedConfig(response: Response) {
  return decodeForwardedConfig(response.headers.get(FORWARDED_REQUEST_HEADER));
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('API_INTERNAL_URL', 'http://api.internal:3001');
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://localhost:3001');
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('isEmbedPath', () => {
  it('matches the embed routes only', () => {
    expect(isEmbedPath('/embed')).toBe(true);
    expect(isEmbedPath(`/embed/${PUBLIC_KEY}`)).toBe(true);
    expect(isEmbedPath('/embedded')).toBe(false);
    expect(isEmbedPath('/en/embed/x')).toBe(false);
    expect(isEmbedPath('/en')).toBe(false);
  });
});

describe('embed proxy', () => {
  it('SEG-07 the embed CSP lists only the organization allowed domains in frame-ancestors', async () => {
    apiReturns(apiWidgetConfig({ allowedDomains: ['customer.example', '*.shop.example'] }));

    const response = await handleEmbedRequest(embedRequest());

    expect(directive(response, 'frame-ancestors')).toBe(
      'frame-ancestors customer.example *.shop.example',
    );
  });

  it('SEG-07 test mode adds the localhost sources', async () => {
    apiReturns(apiWidgetConfig({ allowedDomains: ['customer.example'], testMode: true }));

    const response = await handleEmbedRequest(embedRequest());

    expect(directive(response, 'frame-ancestors')).toBe(
      'frame-ancestors customer.example http://localhost:* http://127.0.0.1:*',
    );
  });

  it('SEG-07 localhost is not framed outside test mode', async () => {
    apiReturns(apiWidgetConfig({ allowedDomains: ['localhost:3000'], testMode: false }));

    const response = await handleEmbedRequest(embedRequest());

    expect(directive(response, 'frame-ancestors')).toBe("frame-ancestors 'none'");
  });

  it('RN-19 an organization without allowed domains cannot be framed anywhere', async () => {
    apiReturns(apiWidgetConfig({ allowedDomains: [], testMode: false }));

    const response = await handleEmbedRequest(embedRequest());

    expect(directive(response, 'frame-ancestors')).toBe("frame-ancestors 'none'");
  });

  it('SEG-06 the embed CSP keeps the nonce and sends it to the page', async () => {
    apiReturns(apiWidgetConfig());

    const response = await handleEmbedRequest(embedRequest());
    const csp = response.headers.get('content-security-policy');
    const nonce = /'nonce-([^']+)'/.exec(csp ?? '')?.[1];

    expect(nonce).toBeTruthy();
    expect(response.headers.get('x-middleware-request-x-nonce')).toBe(nonce);
    expect(response.headers.get('x-middleware-request-content-security-policy')).toBe(csp);
    expect(directive(response, 'script-src')).not.toContain("'unsafe-inline'");
  });

  it('RF-WID-02 forwards the validated config to the page', async () => {
    apiReturns(apiWidgetConfig({ assistantName: 'Aria' }));

    const response = await handleEmbedRequest(embedRequest());

    expect(forwardedConfig(response)).toMatchObject({
      publicKey: PUBLIC_KEY,
      config: { assistantName: 'Aria', allowedDomains: ['customer.example'] },
    });
  });

  it('RF-WID-02 asks the internal API for the key without credentials or redirects', async () => {
    apiReturns(apiWidgetConfig());

    await handleEmbedRequest(embedRequest());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(`http://api.internal:3001/api/widget/${PUBLIC_KEY}/config`);
    expect(init).toMatchObject({ cache: 'no-store', redirect: 'error' });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(init?.credentials).toBeUndefined();
  });

  it('RF-WID-02 uses the public API url when no internal one is set', async () => {
    vi.stubEnv('API_INTERNAL_URL', undefined);
    apiReturns(apiWidgetConfig());

    await handleEmbedRequest(embedRequest());

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `http://localhost:3001/api/widget/${PUBLIC_KEY}/config`,
    );
  });

  it('RN-19 an unknown key renders the unavailable page', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: { code: 'WIDGET_DISABLED' } }, { status: 404 }),
    );

    const response = await handleEmbedRequest(embedRequest());

    expect(directive(response, 'frame-ancestors')).toBe('frame-ancestors *');
    expect(response.headers.get(FORWARDED_REQUEST_HEADER)).toBeNull();
    expect(response.headers.get('x-robots-tag')).toContain('noindex');
  });

  it('RN-19 the API being unreachable renders the unavailable page', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    const response = await handleEmbedRequest(embedRequest());

    expect(directive(response, 'frame-ancestors')).toBe('frame-ancestors *');
    expect(response.headers.get(FORWARDED_REQUEST_HEADER)).toBeNull();
  });

  it('RN-19 a config request that times out renders the unavailable page', async () => {
    fetchMock.mockRejectedValue(new DOMException('The operation timed out', 'TimeoutError'));

    const response = await handleEmbedRequest(embedRequest());

    expect(directive(response, 'frame-ancestors')).toBe('frame-ancestors *');
  });

  it('RN-19 an answer that is not a public config renders the unavailable page', async () => {
    fetchMock.mockResolvedValue(Response.json({ color: 'red' }));

    const response = await handleEmbedRequest(embedRequest());

    expect(directive(response, 'frame-ancestors')).toBe('frame-ancestors *');
    expect(response.headers.get(FORWARDED_REQUEST_HEADER)).toBeNull();
  });

  it('RN-19 without an API address the unavailable page is shown', async () => {
    vi.stubEnv('API_INTERNAL_URL', undefined);
    vi.stubEnv('NEXT_PUBLIC_API_URL', undefined);

    const response = await handleEmbedRequest(embedRequest());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(directive(response, 'frame-ancestors')).toBe('frame-ancestors *');
  });

  it('SEG-07 a key that is not a public key never reaches the API', async () => {
    const response = await handleEmbedRequest(embedRequest('/embed/pk%2F..%2Fadmin'));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(directive(response, 'frame-ancestors')).toBe('frame-ancestors *');
  });

  it('SEG-07 other embed paths are never framed and never reach the API', async () => {
    for (const path of ['/embed', `/embed/${PUBLIC_KEY}/extra`]) {
      const response = await handleEmbedRequest(embedRequest(path));

      expect(directive(response, 'frame-ancestors')).toBe("frame-ancestors 'none'");
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('SEG-07 an incoming config header is dropped when the API fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    const forged = encodeForwardedConfig({
      publicKey: PUBLIC_KEY,
      config: embedConfig({ allowedDomains: ['evil.example'] }),
    });

    const response = await handleEmbedRequest(
      embedRequest(undefined, { [EMBED_CONFIG_HEADER]: forged }),
    );

    expect(response.headers.get(FORWARDED_REQUEST_HEADER)).toBeNull();
    expect(response.headers.get('x-middleware-override-headers')).not.toContain(
      EMBED_CONFIG_HEADER,
    );
    expect(directive(response, 'frame-ancestors')).toBe('frame-ancestors *');
  });

  it('SEG-07 an incoming config header is overwritten by the API answer', async () => {
    apiReturns(apiWidgetConfig({ allowedDomains: ['customer.example'] }));
    const forged = encodeForwardedConfig({
      publicKey: PUBLIC_KEY,
      config: embedConfig({ allowedDomains: ['evil.example'] }),
    });

    const response = await handleEmbedRequest(
      embedRequest(undefined, { [EMBED_CONFIG_HEADER]: forged }),
    );

    expect(forwardedConfig(response)?.config.allowedDomains).toEqual(['customer.example']);
    expect(directive(response, 'frame-ancestors')).toBe('frame-ancestors customer.example');
  });

  it('PRIV-03 the embed response sets no cookie and does not redirect to a locale', async () => {
    apiReturns(apiWidgetConfig());

    const response = await handleEmbedRequest(
      embedRequest(undefined, { 'accept-language': 'pt-BR', cookie: 'NEXT_LOCALE=pt' }),
    );

    expect(response.headers.get('set-cookie')).toBeNull();
    expect(response.headers.get('location')).toBeNull();
    expect(response.status).toBe(200);
  });

  it('RN-19 every embed response is not cached and not indexed', async () => {
    apiReturns(apiWidgetConfig());
    const found = await handleEmbedRequest(embedRequest());
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    const unavailable = await handleEmbedRequest(embedRequest());

    for (const response of [found, unavailable]) {
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    }
  });
});
