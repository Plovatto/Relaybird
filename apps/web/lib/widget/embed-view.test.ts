import { embedConfig, PUBLIC_KEY, type PublicWidgetConfig } from '@relaybird/embed/test-fixtures';
import { accentStyles, resolveEmbedView } from './embed-view';
import { encodeForwardedConfig } from './forwarded-config';

function headerFor(overrides: Partial<PublicWidgetConfig> = {}) {
  return encodeForwardedConfig({ publicKey: PUBLIC_KEY, config: embedConfig(overrides) });
}

describe('resolveEmbedView', () => {
  it('RF-WID-02 shows the forwarded config for the same key', () => {
    const view = resolveEmbedView({
      publicKey: PUBLIC_KEY,
      forwardedHeader: headerFor(),
      acceptLanguage: null,
      locale: null,
    });

    expect(view.config?.assistantName).toBe('Aria');
  });

  it('RN-19 renders the unavailable view without a forwarded config', () => {
    const view = resolveEmbedView({
      publicKey: PUBLIC_KEY,
      forwardedHeader: null,
      acceptLanguage: 'pt-BR',
      locale: null,
    });

    expect(view).toEqual({ config: null, locale: 'pt' });
  });

  it('SEG-07 a forwarded config for another key is not used', () => {
    const view = resolveEmbedView({
      publicKey: 'pk_live_anotherkey',
      forwardedHeader: headerFor(),
      acceptLanguage: null,
      locale: null,
    });

    expect(view.config).toBeNull();
  });

  it('SEG-07 a malformed forwarded header is not used', () => {
    const view = resolveEmbedView({
      publicKey: PUBLIC_KEY,
      forwardedHeader: 'e30',
      acceptLanguage: null,
      locale: null,
    });

    expect(view.config).toBeNull();
  });

  it('RF-WID-10 the browser language wins and the organization default is the fallback', () => {
    const portugueseOrg = headerFor({ defaultLocale: 'pt' });

    expect(
      resolveEmbedView({
        publicKey: PUBLIC_KEY,
        forwardedHeader: portugueseOrg,
        acceptLanguage: 'en-US,en;q=0.9',
        locale: null,
      }).locale,
    ).toBe('en');
    expect(
      resolveEmbedView({
        publicKey: PUBLIC_KEY,
        forwardedHeader: portugueseOrg,
        acceptLanguage: 'fr-FR',
        locale: null,
      }).locale,
    ).toBe('pt');
    expect(
      resolveEmbedView({
        publicKey: PUBLIC_KEY,
        forwardedHeader: null,
        acceptLanguage: null,
        locale: null,
      }).locale,
    ).toBe('en');
  });

  it('RF-WID-10 the locale query wins over Accept-Language and an invalid value is ignored', () => {
    const resolve = (locale: string | null) =>
      resolveEmbedView({
        publicKey: PUBLIC_KEY,
        forwardedHeader: null,
        acceptLanguage: 'en-US',
        locale,
      }).locale;

    expect(resolve('pt')).toBe('pt');
    expect(resolve('fr')).toBe('en');
    expect(resolve('pt-BR')).toBe('en');
    expect(resolve('')).toBe('en');
  });
});

describe('accentStyles', () => {
  it('RNF-07 sets the accent with a readable foreground', () => {
    expect(accentStyles('#2563eb')).toBe(
      ':root{--widget-accent:#2563eb;--widget-accent-foreground:#ffffff}',
    );
    expect(accentStyles('#ffff00')).toContain('--widget-accent-foreground:#111827');
  });

  it('SEG-07 an invalid color never reaches the stylesheet', () => {
    const css = accentStyles('red;}body{display:none');

    expect(css).toBe(':root{--widget-accent:#2563eb;--widget-accent-foreground:#ffffff}');
  });
});
