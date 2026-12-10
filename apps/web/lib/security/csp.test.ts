import { buildCsp } from './csp';
import { createNonce } from './nonce';

function directive(csp: string, name: string) {
  return csp.split('; ').find((part) => part.startsWith(`${name} `) || part === name);
}

describe('buildCsp', () => {
  it('SEG-06 CSP contains a per-request nonce', () => {
    const nonce = createNonce();
    const csp = buildCsp({ nonce, isDev: false });

    expect(directive(csp, 'script-src')).toContain(`'nonce-${nonce}'`);
    expect(createNonce()).not.toBe(nonce);
  });

  it('SEG-06 script-src never allows unsafe-inline', () => {
    expect(directive(buildCsp({ nonce: 'abc', isDev: false }), 'script-src')).not.toContain(
      "'unsafe-inline'",
    );
    expect(directive(buildCsp({ nonce: 'abc', isDev: true }), 'script-src')).not.toContain(
      "'unsafe-inline'",
    );
  });

  it('SEG-07 dashboard pages send frame-ancestors none', () => {
    expect(directive(buildCsp({ nonce: 'abc', isDev: false }), 'frame-ancestors')).toBe(
      "frame-ancestors 'none'",
    );
  });

  it('SEG-07 the embed CSP lists only the given frame ancestors', () => {
    const csp = buildCsp({
      nonce: 'abc',
      isDev: false,
      frameAncestors: ['customer.example', '*.shop.example', 'http://localhost:*'],
    });

    expect(directive(csp, 'frame-ancestors')).toBe(
      'frame-ancestors customer.example *.shop.example http://localhost:*',
    );
  });

  it('SEG-07 frame ancestors that could inject directives are dropped', () => {
    const csp = buildCsp({
      nonce: 'abc',
      isDev: false,
      frameAncestors: [
        'ok.example',
        "evil.example; script-src 'unsafe-inline'",
        'a.example b.example',
        '',
      ],
    });

    expect(directive(csp, 'frame-ancestors')).toBe('frame-ancestors ok.example');
    expect(csp).not.toContain('unsafe-inline');
  });

  it('SEG-07 an empty or fully invalid frame ancestor list falls back to none', () => {
    expect(
      directive(buildCsp({ nonce: 'abc', isDev: false, frameAncestors: [] }), 'frame-ancestors'),
    ).toBe("frame-ancestors 'none'");
    expect(
      directive(
        buildCsp({ nonce: 'abc', isDev: false, frameAncestors: ["'self'", 'bad;host'] }),
        'frame-ancestors',
      ),
    ).toBe("frame-ancestors 'none'");
  });

  it('SEG-07 none never mixes with host sources', () => {
    const csp = buildCsp({ nonce: 'abc', isDev: false, frameAncestors: ["'none'", 'ok.example'] });

    expect(directive(csp, 'frame-ancestors')).toBe('frame-ancestors ok.example');
  });

  it('allows unsafe-eval only in development', () => {
    expect(directive(buildCsp({ nonce: 'abc', isDev: true }), 'script-src')).toContain(
      "'unsafe-eval'",
    );
    expect(directive(buildCsp({ nonce: 'abc', isDev: false }), 'script-src')).not.toContain(
      "'unsafe-eval'",
    );
  });

  it('upgrades insecure requests only for pages served over https outside development', () => {
    expect(
      directive(
        buildCsp({ nonce: 'abc', isDev: false, secure: true }),
        'upgrade-insecure-requests',
      ),
    ).toBe('upgrade-insecure-requests');
    expect(
      directive(buildCsp({ nonce: 'abc', isDev: true, secure: true }), 'upgrade-insecure-requests'),
    ).toBeUndefined();
    expect(
      directive(buildCsp({ nonce: 'abc', isDev: false }), 'upgrade-insecure-requests'),
    ).toBeUndefined();
  });

  it('adds the api origin to connect-src when configured', () => {
    const csp = buildCsp({
      nonce: 'abc',
      isDev: false,
      apiUrl: 'https://relaybird-api.plovatto.dev/some/path',
    });

    expect(directive(csp, 'connect-src')).toBe(
      "connect-src 'self' https://relaybird-api.plovatto.dev wss://relaybird-api.plovatto.dev",
    );
  });

  it('RF-DOC-07 adds ws for an http api and wss for an https api', () => {
    const http = buildCsp({ nonce: 'abc', isDev: true, apiUrl: 'http://localhost:3001' });
    const https = buildCsp({ nonce: 'abc', isDev: false, apiUrl: 'https://api.example.com' });

    expect(directive(http, 'connect-src')).toBe(
      "connect-src 'self' http://localhost:3001 ws://localhost:3001",
    );
    expect(directive(https, 'connect-src')).toContain('wss://api.example.com');
    expect(directive(https, 'connect-src')).not.toContain(' ws://');
  });

  it('keeps connect-src on self when the api url is missing or invalid', () => {
    expect(directive(buildCsp({ nonce: 'abc', isDev: false }), 'connect-src')).toBe(
      "connect-src 'self'",
    );
    const csp = buildCsp({ nonce: 'abc', isDev: false, apiUrl: 'not a url' });

    expect(directive(csp, 'connect-src')).toBe("connect-src 'self'");
  });

  it('locks down objects, base uri and form targets', () => {
    const csp = buildCsp({ nonce: 'abc', isDev: false });

    expect(directive(csp, 'object-src')).toBe("object-src 'none'");
    expect(directive(csp, 'base-uri')).toBe("base-uri 'self'");
    expect(directive(csp, 'form-action')).toBe("form-action 'self'");
  });
});
