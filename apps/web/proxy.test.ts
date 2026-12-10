import { NextRequest } from 'next/server';
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { embedConfig, PUBLIC_KEY } from '@relaybird/embed/test-fixtures';
import { EMBED_CONFIG_HEADER, encodeForwardedConfig } from '@/lib/widget/forwarded-config';
import proxy, { config } from './proxy';

async function redirectLocationFor(acceptLanguage?: string) {
  const headers = acceptLanguage ? { 'accept-language': acceptLanguage } : undefined;
  const response = await proxy(new NextRequest('http://localhost:3000/', { headers }));
  return new URL(response.headers.get('location') ?? '').pathname;
}

function pathRequest(path: string) {
  return new NextRequest(`http://localhost:3000${path}`);
}

function nonceFrom(csp: string | null) {
  return /'nonce-([^']+)'/.exec(csp ?? '')?.[1];
}

describe('proxy', () => {
  it('redirects to /pt when Accept-Language prefers Portuguese', async () => {
    expect(await redirectLocationFor('pt-BR,pt;q=0.9')).toBe('/pt');
  });

  it('redirects to /en when Accept-Language prefers English', async () => {
    expect(await redirectLocationFor('en-US,en;q=0.9')).toBe('/en');
  });

  it('redirects to /en when Accept-Language is an unsupported language', async () => {
    expect(await redirectLocationFor('fr')).toBe('/en');
  });

  it('redirects to /en when there is no Accept-Language header', async () => {
    expect(await redirectLocationFor()).toBe('/en');
  });

  it('SEG-06 CSP contains a per-request nonce', async () => {
    const first = await proxy(pathRequest('/en'));
    const second = await proxy(pathRequest('/en'));
    const firstNonce = nonceFrom(first.headers.get('content-security-policy'));
    const secondNonce = nonceFrom(second.headers.get('content-security-policy'));

    expect(firstNonce).toBeTruthy();
    expect(secondNonce).toBeTruthy();
    expect(firstNonce).not.toBe(secondNonce);
  });

  it('SEG-06 forwards the same nonce to the page as the x-nonce request header', async () => {
    const response = await proxy(pathRequest('/pt'));
    const csp = response.headers.get('content-security-policy');

    expect(response.headers.get('x-middleware-request-x-nonce')).toBe(nonceFrom(csp));
    expect(response.headers.get('x-middleware-request-content-security-policy')).toBe(csp);
  });

  it('SEG-07 dashboard pages send frame-ancestors none', async () => {
    const response = await proxy(pathRequest('/en'));

    expect(response.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
  });

  it('SEG-06 script-src has no unsafe-inline', async () => {
    const csp = (await proxy(pathRequest('/en'))).headers.get('content-security-policy') ?? '';
    const scriptSrc = csp.split('; ').find((part) => part.startsWith('script-src ')) ?? '';

    expect(scriptSrc).not.toContain("'unsafe-inline'");
  });

  it('sends the CSP on locale redirects too', async () => {
    const response = await proxy(pathRequest('/'));

    expect(response.headers.get('location')).toBeTruthy();
    expect(response.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
  });

  describe('embed routes', () => {
    beforeEach(() => {
      vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockRejectedValue(new TypeError('down')));
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('PRIV-03 /embed skips locale routing, so it never redirects or sets a locale cookie', async () => {
      const response = await proxy(
        new NextRequest('http://localhost:3000/embed/pk_live_abc', {
          headers: { 'accept-language': 'pt-BR' },
        }),
      );

      expect(response.headers.get('location')).toBeNull();
      expect(response.headers.get('set-cookie')).toBeNull();
      expect(response.status).toBe(200);
    });

    it('SEG-07 the matcher runs the proxy on every embed path, dotted or not', () => {
      for (const path of ['/embed', '/embed/pk_live_abc', '/embed/a.b', '/embed/pk_live_abc/x.y']) {
        expect(unstable_doesMiddlewareMatch({ config, url: `http://localhost:3000${path}` })).toBe(
          true,
        );
      }
      for (const path of [
        '/favicon.ico',
        '/_next/static/app.js',
        '/logo.png',
        '/embed.js',
        '/embed.css',
      ]) {
        expect(unstable_doesMiddlewareMatch({ config, url: `http://localhost:3000${path}` })).toBe(
          false,
        );
      }
    });

    it('SEG-07 a dotted embed path gets the embed csp, no-store and no forwarded config', async () => {
      const forged = encodeForwardedConfig({ publicKey: PUBLIC_KEY, config: embedConfig() });

      for (const path of ['/embed/a.b', `/embed/${PUBLIC_KEY}/.`]) {
        const response = await proxy(
          new NextRequest(`http://localhost:3000${path}`, {
            headers: { [EMBED_CONFIG_HEADER]: forged },
          }),
        );

        expect(response.headers.get('content-security-policy')).toMatch(
          /frame-ancestors (\*|'none')/,
        );
        expect(response.headers.get('cache-control')).toBe('no-store');
        expect(response.headers.get(`x-middleware-request-${EMBED_CONFIG_HEADER}`)).toBeNull();
      }
    });

    it('SEG-07 only the embed routes leave the none frame-ancestors of the dashboard', async () => {
      const embed = await proxy(pathRequest('/embed/pk_live_abc'));
      const dashboard = await proxy(pathRequest('/pt'));

      expect(embed.headers.get('content-security-policy')).toContain('frame-ancestors *');
      expect(dashboard.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
    });
  });
});
