import { describe, expect, it } from 'vitest';
import { isHostAllowed, parseConfig, type LoaderConfig } from '../src/config';
import { LOADER_TEXT, pickLocale } from '../src/text';
import { configFixture } from './fixtures';

function parsed(overrides: Record<string, unknown> = {}): LoaderConfig {
  const config = parseConfig(configFixture(overrides));
  if (!config) {
    throw new Error('The fixture must parse');
  }
  return config;
}

function location(host: string) {
  return { hostname: host.split(':')[0] ?? host, host };
}

describe('parseConfig', () => {
  it('RF-WID-01 reads the public configuration of decision 144', () => {
    expect(parsed({ color: '#0a0b0c', position: 'left', launcherLabel: ' Help ' })).toEqual({
      color: '#0a0b0c',
      position: 'left',
      launcherLabel: 'Help',
      defaultLocale: 'en',
      allowedDomains: ['customer.example'],
      testMode: false,
    });
  });

  it('RF-WID-01 rejects values that are not a configuration object', () => {
    for (const value of [null, undefined, 'x', 3, [], true]) {
      expect(parseConfig(value)).toBeNull();
    }
  });

  it('SEG-17 rejects a color that is not a lowercase hex value, so nothing reaches the style', () => {
    for (const color of ['red', '#FFF', '#2563EB', '#2563eb;} body{display:none', 'url(x)', 7]) {
      expect(parseConfig(configFixture({ color }))).toBeNull();
    }
  });

  it('RF-WID-01 rejects an unknown position, locale or test mode value', () => {
    expect(parseConfig(configFixture({ position: 'top' }))).toBeNull();
    expect(parseConfig(configFixture({ defaultLocale: 'fr' }))).toBeNull();
    expect(parseConfig(configFixture({ testMode: 'yes' }))).toBeNull();
  });

  it('RF-WID-01 rejects allowed domains that are not a short list of strings', () => {
    expect(parseConfig(configFixture({ allowedDomains: 'customer.example' }))).toBeNull();
    expect(parseConfig(configFixture({ allowedDomains: ['a.example', 3] }))).toBeNull();
    const eleven = Array.from({ length: 11 }, (_, index) => `site${index}.example`);
    expect(parseConfig(configFixture({ allowedDomains: eleven }))).toBeNull();
  });

  it('RF-WID-01 turns an empty or blank launcher label into null and caps it at 30 characters', () => {
    expect(parsed({ launcherLabel: '   ' }).launcherLabel).toBeNull();
    expect(parsed({ launcherLabel: 'x'.repeat(50) }).launcherLabel).toBe('x'.repeat(30));
    expect(parseConfig(configFixture({ launcherLabel: 5 }))).toBeNull();
  });
});

describe('isHostAllowed', () => {
  it('RN-19 an empty list runs nowhere', () => {
    expect(isHostAllowed(location('customer.example'), parsed({ allowedDomains: [] }))).toBe(false);
  });

  it('RN-19 matches a listed host exactly, ignoring case', () => {
    const config = parsed({ allowedDomains: ['Customer.Example'] });
    expect(isHostAllowed(location('customer.example'), config)).toBe(true);
    expect(isHostAllowed(location('CUSTOMER.example'), config)).toBe(true);
    expect(isHostAllowed(location('www.customer.example'), config)).toBe(false);
    expect(isHostAllowed(location('evilcustomer.example'), config)).toBe(false);
  });

  it('RN-19 a wildcard entry matches subdomains but not the bare domain or look-alikes', () => {
    const config = parsed({ allowedDomains: ['*.customer.example'] });
    expect(isHostAllowed(location('www.customer.example'), config)).toBe(true);
    expect(isHostAllowed(location('a.b.customer.example'), config)).toBe(true);
    expect(isHostAllowed(location('customer.example'), config)).toBe(false);
    expect(isHostAllowed(location('evil-customer.example'), config)).toBe(false);
    expect(isHostAllowed(location('customer.example.evil.test'), config)).toBe(false);
  });

  it('RN-19 localhost runs only while test mode is on', () => {
    const off = parsed({ allowedDomains: [], testMode: false });
    const on = parsed({ allowedDomains: [], testMode: true });
    expect(isHostAllowed(location('localhost:3000'), off)).toBe(false);
    expect(isHostAllowed(location('127.0.0.1:8080'), off)).toBe(false);
    expect(isHostAllowed(location('localhost:3000'), on)).toBe(true);
    expect(isHostAllowed(location('127.0.0.1:8080'), on)).toBe(true);
    expect(isHostAllowed(location('customer.example'), on)).toBe(false);
  });

  it('RN-19 an entry with a port must match the page host and port', () => {
    const config = parsed({ allowedDomains: ['localhost:3000'], testMode: true });
    expect(isHostAllowed(location('localhost:3000'), config)).toBe(true);
    const strict = parsed({ allowedDomains: ['staging.customer.example:8443'] });
    expect(isHostAllowed(location('staging.customer.example:8443'), strict)).toBe(true);
    expect(isHostAllowed(location('staging.customer.example:9000'), strict)).toBe(false);
    expect(isHostAllowed(location('staging.customer.example'), strict)).toBe(false);
  });
});

describe('pickLocale', () => {
  it('RF-WID-10 picks the first Portuguese or English language by preference order', () => {
    expect(pickLocale(['fr-FR', 'pt-BR', 'en-US'], 'en')).toBe('pt');
    expect(pickLocale(['en-GB', 'pt'], 'pt')).toBe('en');
  });

  it('RF-WID-10 falls back to the organization default', () => {
    expect(pickLocale(['fr', 'de'], 'pt')).toBe('pt');
    expect(pickLocale([], 'en')).toBe('en');
  });

  it('RF-WID-10 has launcher texts in both languages', () => {
    expect(LOADER_TEXT.en.launcherLabel).toBe('Chat with us');
    expect(LOADER_TEXT.pt.launcherLabel).toBe('Fale conosco');
  });
});
