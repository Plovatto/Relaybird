export const PROTOCOL_SOURCE = 'relaybird';

export type ResizeMode = 'panel' | 'full';

export type RelaybirdMessage =
  | { source: typeof PROTOCOL_SOURCE; type: 'init'; publicKey: string; pageUrl: string }
  | { source: typeof PROTOCOL_SOURCE; type: 'ready' }
  | { source: typeof PROTOCOL_SOURCE; type: 'open' }
  | { source: typeof PROTOCOL_SOURCE; type: 'close' }
  | { source: typeof PROTOCOL_SOURCE; type: 'unread'; count: number }
  | { source: typeof PROTOCOL_SOURCE; type: 'resize'; mode: ResizeMode };

export const MAX_PUBLIC_KEY_LENGTH = 64;
export const PUBLIC_KEY_PATTERN = /^[A-Za-z0-9_]{1,64}$/;
export const MAX_PAGE_URL_LENGTH = 2000;
export const MAX_UNREAD_COUNT = 9999;

const RESIZE_MODES: readonly unknown[] = ['panel', 'full'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBoundedString(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= max;
}

export function isRelaybirdMessage(value: unknown): value is RelaybirdMessage {
  if (!isRecord(value) || value.source !== PROTOCOL_SOURCE) {
    return false;
  }
  switch (value.type) {
    case 'init':
      return (
        isBoundedString(value.publicKey, MAX_PUBLIC_KEY_LENGTH) &&
        isBoundedString(value.pageUrl, MAX_PAGE_URL_LENGTH)
      );
    case 'ready':
    case 'open':
    case 'close':
      return true;
    case 'unread':
      return (
        typeof value.count === 'number' &&
        Number.isInteger(value.count) &&
        value.count >= 0 &&
        value.count <= MAX_UNREAD_COUNT
      );
    case 'resize':
      return RESIZE_MODES.includes(value.mode);
    default:
      return false;
  }
}
