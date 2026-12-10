import { parseEmbedBootstrap, serializeEmbedBootstrap } from '../src/bootstrap';
import { apiWidgetConfig, embedConfig, PUBLIC_KEY } from './fixtures';

const bootstrap = {
  publicKey: PUBLIC_KEY,
  locale: 'pt' as const,
  siteUrl: 'https://relaybird.example',
  apiUrl: 'https://api.relaybird.example',
  config: embedConfig(),
};

describe('embed bootstrap', () => {
  it('RF-WID-02 reads back what the server wrote', () => {
    expect(parseEmbedBootstrap(serializeEmbedBootstrap(bootstrap))).toEqual(bootstrap);
  });

  it('SEG-06 escapes markup so the JSON cannot close its script element', () => {
    const text = serializeEmbedBootstrap({
      ...bootstrap,
      config: embedConfig({ welcome: { pt: '</script><script>alert(1)</script>', en: 'Hi' } }),
    });

    expect(text).not.toContain('<');
    expect(parseEmbedBootstrap(text)?.config.welcome.pt).toBe('</script><script>alert(1)</script>');
  });

  it('RF-WID-02 rejects anything that is not a valid bootstrap', () => {
    const valid = { ...bootstrap, config: apiWidgetConfig() };

    expect(parseEmbedBootstrap(null)).toBeNull();
    expect(parseEmbedBootstrap('')).toBeNull();
    expect(parseEmbedBootstrap('{')).toBeNull();
    expect(parseEmbedBootstrap('null')).toBeNull();
    expect(parseEmbedBootstrap(JSON.stringify({ ...valid, publicKey: 'pk live' }))).toBeNull();
    expect(parseEmbedBootstrap(JSON.stringify({ ...valid, locale: 'fr' }))).toBeNull();
    expect(parseEmbedBootstrap(JSON.stringify({ ...valid, config: { color: 'red' } }))).toBeNull();
  });

  it('RF-WID-08 keeps only an http or https site address for the badge', () => {
    const unsafe = JSON.stringify({ ...bootstrap, siteUrl: 'javascript:alert(1)' });
    const withPath = JSON.stringify({ ...bootstrap, siteUrl: 'https://relaybird.example/x?y' });

    expect(parseEmbedBootstrap(unsafe)?.siteUrl).toBeUndefined();
    expect(parseEmbedBootstrap(withPath)?.siteUrl).toBe('https://relaybird.example');
  });

  it('RF-WID-04 keeps only the origin of an http or https API address', () => {
    const unsafe = JSON.stringify({ ...bootstrap, apiUrl: 'javascript:alert(1)' });
    const withPath = JSON.stringify({ ...bootstrap, apiUrl: 'https://api.relaybird.example/v1?x' });
    const missing = JSON.stringify({ ...bootstrap, apiUrl: undefined });

    expect(parseEmbedBootstrap(unsafe)?.apiUrl).toBeUndefined();
    expect(parseEmbedBootstrap(withPath)?.apiUrl).toBe('https://api.relaybird.example');
    expect(parseEmbedBootstrap(missing)?.apiUrl).toBeUndefined();
  });
});
