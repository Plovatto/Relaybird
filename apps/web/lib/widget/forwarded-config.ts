import { PUBLIC_KEY_PATTERN } from '@relaybird/loader/protocol';
import { type EmbedConfig, parseEmbedConfig } from './config';

export const EMBED_CONFIG_HEADER = 'x-relaybird-embed-config';

const MAX_ENCODED_LENGTH = 12_000;
const BASE64_URL = /^[A-Za-z0-9_-]+$/;

export type ForwardedConfig = Readonly<{ publicKey: string; config: EmbedConfig }>;

function toBase64Url(text: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replaceAll('-', '+').replaceAll('_', '/');
  const binary = atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, '='));
  return new TextDecoder('utf-8', { fatal: true }).decode(
    Uint8Array.from(binary, (char) => char.charCodeAt(0)),
  );
}

export function encodeForwardedConfig(forwarded: ForwardedConfig): string {
  return toBase64Url(JSON.stringify(forwarded));
}

export function decodeForwardedConfig(encoded: string | null | undefined): ForwardedConfig | null {
  if (!encoded || encoded.length > MAX_ENCODED_LENGTH || !BASE64_URL.test(encoded)) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(fromBase64Url(encoded));
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }
    const { publicKey, config } = parsed as Record<string, unknown>;
    if (typeof publicKey !== 'string' || !PUBLIC_KEY_PATTERN.test(publicKey)) {
      return null;
    }
    const validated = parseEmbedConfig(config);
    return validated ? { publicKey, config: validated } : null;
  } catch {
    return null;
  }
}
