import type { WidgetLocale } from '@relaybird/loader/config';
import { PUBLIC_KEY_PATTERN } from '@relaybird/loader/protocol';
import { type EmbedConfig, parseEmbedConfig } from './config';
import { safeSiteUrl } from './site-url';

export const EMBED_ROOT_ID = 'relaybird-embed';
export const EMBED_BOOTSTRAP_ID = 'relaybird-embed-bootstrap';
export const EMBED_SCRIPT_PATH = '/embed.js';
export const EMBED_STYLESHEET_PATH = '/embed.css';

export type EmbedBootstrap = Readonly<{
  publicKey: string;
  locale: WidgetLocale;
  siteUrl?: string | undefined;
  apiUrl?: string | undefined;
  config: EmbedConfig;
}>;

export function serializeEmbedBootstrap(bootstrap: EmbedBootstrap): string {
  return JSON.stringify(bootstrap).replaceAll('<', '\\u003c');
}

export function parseEmbedBootstrap(text: string | null | undefined): EmbedBootstrap | null {
  if (!text) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }
    const { publicKey, locale, siteUrl, apiUrl, config } = parsed as Record<string, unknown>;
    if (typeof publicKey !== 'string' || !PUBLIC_KEY_PATTERN.test(publicKey)) {
      return null;
    }
    if (locale !== 'pt' && locale !== 'en') {
      return null;
    }
    const validated = parseEmbedConfig(config);
    if (!validated) {
      return null;
    }
    return {
      publicKey,
      locale,
      siteUrl: typeof siteUrl === 'string' ? safeSiteUrl(siteUrl) : undefined,
      apiUrl: typeof apiUrl === 'string' ? safeSiteUrl(apiUrl) : undefined,
      config: validated,
    };
  } catch {
    return null;
  }
}
