import {
  apiWidgetConfig,
  embedConfig,
  PUBLIC_KEY,
  type PublicWidgetConfig,
} from '@relaybird/embed/test-fixtures';
import { decodeForwardedConfig, encodeForwardedConfig } from './forwarded-config';

function forwarded(overrides: Partial<PublicWidgetConfig> = {}) {
  return { publicKey: PUBLIC_KEY, config: embedConfig(overrides) };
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

  it('RF-WID-02 round-trips a config with every field at its maximum', () => {
    const domain = 'a'.repeat(253);
    const maxima = forwarded({
      organizationName: '界'.repeat(120),
      assistantName: '界'.repeat(120),
      launcherLabel: '界'.repeat(30),
      welcome: { pt: '界'.repeat(1000), en: '界'.repeat(1000) },
      allowedDomains: Array.from({ length: 10 }, (_, index) => `${index}${domain.slice(1)}`),
    });
    const encoded = encodeForwardedConfig(maxima);

    expect(encoded.length).toBeGreaterThan(12_000);
    expect(decodeForwardedConfig(encoded)).toEqual(maxima);
  });

  it('RF-WID-02 round-trips the worst case of JSON escaping', () => {
    const escaped = '\u0001'.repeat(1000);
    const worst = forwarded({
      organizationName: '\u0001'.repeat(120),
      assistantName: '\u0001'.repeat(120),
      launcherLabel: '\u0001'.repeat(30),
      welcome: { pt: escaped, en: escaped },
      allowedDomains: Array.from({ length: 10 }, (_, index) => `${index}${'a'.repeat(252)}`),
    });

    expect(decodeForwardedConfig(encodeForwardedConfig(worst))).toEqual(worst);
  });

  it('SEG-07 rejects a missing, malformed or oversized header value', () => {
    expect(decodeForwardedConfig(null)).toBeNull();
    expect(decodeForwardedConfig(undefined)).toBeNull();
    expect(decodeForwardedConfig('')).toBeNull();
    expect(decodeForwardedConfig('not base64!')).toBeNull();
    expect(decodeForwardedConfig('e30')).toBeNull();
    expect(decodeForwardedConfig('A'.repeat(30_000))).toBeNull();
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
