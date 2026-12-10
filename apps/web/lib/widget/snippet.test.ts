import { buildInstallSnippet, resolveSiteUrl } from './snippet';

describe('install snippet', () => {
  it('RF-WID-09 loads widget.js from the site with the public key and async', () => {
    expect(buildInstallSnippet('https://relaybird.example', 'pk_live_abc123')).toBe(
      '<script src="https://relaybird.example/widget.js" data-key="pk_live_abc123" async></script>',
    );
  });

  it('RF-WID-09 needs no data-api attribute because the loader carries the API address', () => {
    expect(buildInstallSnippet('https://relaybird.example', 'pk_live_abc123')).not.toContain(
      'data-api',
    );
  });

  it('RF-WID-09 uses the configured site origin without a path', () => {
    expect(resolveSiteUrl('https://relaybird.example/app?x=1', 'http://localhost:3000')).toBe(
      'https://relaybird.example',
    );
  });

  it.each([undefined, '', 'not a url', 'javascript:alert(1)'])(
    'RF-WID-09 falls back to the page origin when the site url is %j',
    (configured) => {
      expect(resolveSiteUrl(configured, 'http://localhost:3000')).toBe('http://localhost:3000');
    },
  );
});
