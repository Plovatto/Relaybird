import type { EmbedConfig } from '@relaybird/embed/config';
import type { WidgetLocale } from '@relaybird/loader/config';
import { readableTextOn, safeAccentColor } from './color';
import { decodeForwardedConfig } from './forwarded-config';
import { parseRequestedLocale, pickEmbedLocale } from './locale';

const FALLBACK_LOCALE: WidgetLocale = 'en';

export type EmbedView = Readonly<{ config: EmbedConfig | null; locale: WidgetLocale }>;

type EmbedViewInput = Readonly<{
  publicKey: string;
  forwardedHeader: string | null;
  acceptLanguage: string | null;
  locale: string | null;
}>;

export function resolveEmbedView({
  publicKey,
  forwardedHeader,
  acceptLanguage,
  locale,
}: EmbedViewInput): EmbedView {
  const forwarded = decodeForwardedConfig(forwardedHeader);
  const config = forwarded?.publicKey === publicKey ? forwarded.config : null;
  return {
    config,
    locale:
      parseRequestedLocale(locale) ??
      pickEmbedLocale(acceptLanguage, config?.defaultLocale ?? FALLBACK_LOCALE),
  };
}

export function accentStyles(color: string): string {
  const accent = safeAccentColor(color);
  return `:root{--widget-accent:${accent};--widget-accent-foreground:${readableTextOn(accent)}}`;
}
