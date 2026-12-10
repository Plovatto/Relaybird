import { apiWidgetConfig, PUBLIC_KEY, type PublicWidgetConfig } from '@/test-utils/widget-fixture';
import { parseEmbedConfig } from './config';
import { decodeForwardedConfig, encodeForwardedConfig } from './forwarded-config';

function forwarded(overrides: Partial<PublicWidgetConfig> = {}) {
  const config = parseEmbedConfig(apiWidgetConfig(overrides));
  if (!config) {
    throw new Error('fixture config is invalid');
  }
  return { publicKey: PUBLIC_KEY, config };
}

function encodeRaw(value: unknown) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

describe('forwarded config', () => {
  it('round-trips the config with accents and an emoji', () => {
    const original = forwarded({
      organizationName: 'Açaí & Café',
      welcome: { pt: 'Olá, tudo bem? 😀', en: 'Hello' },
    });
    const encoded = encodeForwardedConfig(original);

    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeForwardedConfig(encoded)).toEqual(original);
  });

  it('SEG-07 rejects a missing, malformed or oversized header value', () => {
    expect(decodeForwardedConfig(null)).toBeNull();
    expect(decodeForwardedConfig(undefined)).toBeNull();
    expect(decodeForwardedConfig('')).toBeNull();
    expect(decodeForwardedConfig('not base64!')).toBeNull();
    expect(decodeForwardedConfig('e30')).toBeNull();
    expect(decodeForwardedConfig('A'.repeat(13_000))).toBeNull();
  });

  it('SEG-07 rejects a payload whose config or key fails validation', () => {
    const good = forwarded();

    expect(decodeForwardedConfig(encodeRaw({ ...good, publicKey: '../x' }))).toBeNull();
    expect(
      decodeForwardedConfig(encodeRaw({ publicKey: PUBLIC_KEY, config: { color: 'red' } })),
    ).toBeNull();
    expect(decodeForwardedConfig(encodeRaw([good]))).toBeNull();
    expect(decodeForwardedConfig(encodeRaw('text'))).toBeNull();
  });

  it('SEG-07 re-validates domains of a forged payload', () => {
    const forged = encodeRaw({
      publicKey: PUBLIC_KEY,
      config: apiWidgetConfig({ allowedDomains: ['a.example; frame-ancestors *'] }),
    });

    expect(decodeForwardedConfig(forged)?.config.allowedDomains).toEqual([]);
  });
});
