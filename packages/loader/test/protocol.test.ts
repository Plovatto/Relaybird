import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  isRelaybirdMessage,
  MAX_PAGE_URL_LENGTH,
  MAX_PUBLIC_KEY_LENGTH,
  MAX_UNREAD_COUNT,
  PROTOCOL_SOURCE,
  PUBLIC_KEY_PATTERN,
} from '../src/protocol';

const validMessage = fc.oneof(
  fc.record({
    source: fc.constant(PROTOCOL_SOURCE),
    type: fc.constant('init'),
    publicKey: fc.string({ minLength: 1, maxLength: MAX_PUBLIC_KEY_LENGTH }),
    pageUrl: fc.string({ minLength: 1, maxLength: MAX_PAGE_URL_LENGTH }),
  }),
  fc.record({
    source: fc.constant(PROTOCOL_SOURCE),
    type: fc.constantFrom('ready', 'open', 'close'),
  }),
  fc.record({
    source: fc.constant(PROTOCOL_SOURCE),
    type: fc.constant('unread'),
    count: fc.integer({ min: 0, max: MAX_UNREAD_COUNT }),
  }),
  fc.record({
    source: fc.constant(PROTOCOL_SOURCE),
    type: fc.constant('resize'),
    mode: fc.constantFrom('panel', 'full'),
  }),
);

function isWellFormed(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (record.source !== PROTOCOL_SOURCE) {
    return false;
  }
  switch (record.type) {
    case 'init':
      return (
        typeof record.publicKey === 'string' &&
        record.publicKey.length >= 1 &&
        record.publicKey.length <= MAX_PUBLIC_KEY_LENGTH &&
        typeof record.pageUrl === 'string' &&
        record.pageUrl.length >= 1 &&
        record.pageUrl.length <= MAX_PAGE_URL_LENGTH
      );
    case 'ready':
    case 'open':
    case 'close':
      return true;
    case 'unread':
      return (
        typeof record.count === 'number' &&
        Number.isInteger(record.count) &&
        record.count >= 0 &&
        record.count <= MAX_UNREAD_COUNT
      );
    case 'resize':
      return record.mode === 'panel' || record.mode === 'full';
    default:
      return false;
  }
}

describe('widget protocol guards', () => {
  it('RF-WID-03 accepts every well formed message', () => {
    fc.assert(fc.property(validMessage, (message) => isRelaybirdMessage(message)));
  });

  it('RF-WID-03 random values never pass unless they are well formed', () => {
    fc.assert(
      fc.property(fc.anything(), (value) => isRelaybirdMessage(value) === isWellFormed(value)),
      { numRuns: 500 },
    );
  });

  it('RF-WID-03 random records that carry the source never pass unless they are well formed', () => {
    const loose = fc.record(
      {
        source: fc.oneof(fc.constant(PROTOCOL_SOURCE), fc.string()),
        type: fc.oneof(
          fc.constantFrom('init', 'ready', 'open', 'close', 'unread', 'resize'),
          fc.string(),
        ),
        count: fc.anything(),
        mode: fc.anything(),
        publicKey: fc.anything(),
        pageUrl: fc.anything(),
      },
      { requiredKeys: [] },
    );
    fc.assert(
      fc.property(loose, (value) => isRelaybirdMessage(value) === isWellFormed(value)),
      { numRuns: 1000 },
    );
  });

  it('RF-WID-03 messages without the relaybird source are rejected', () => {
    expect(isRelaybirdMessage({ type: 'open' })).toBe(false);
    expect(isRelaybirdMessage({ source: 'other', type: 'open' })).toBe(false);
    expect(isRelaybirdMessage({ source: 'Relaybird', type: 'open' })).toBe(false);
  });

  it('RF-WID-03 unknown types are rejected', () => {
    expect(isRelaybirdMessage({ source: PROTOCOL_SOURCE, type: 'conversation' })).toBe(false);
    expect(isRelaybirdMessage({ source: PROTOCOL_SOURCE })).toBe(false);
    expect(isRelaybirdMessage({ source: PROTOCOL_SOURCE, type: 1 })).toBe(false);
  });

  it('RF-WID-03 values that are not records are rejected', () => {
    for (const value of [null, undefined, 'open', 3, true, [], [PROTOCOL_SOURCE, 'open']]) {
      expect(isRelaybirdMessage(value)).toBe(false);
    }
  });

  it('RF-WID-03 unread needs a non negative integer within the limit', () => {
    const unread = (count: unknown) => ({ source: PROTOCOL_SOURCE, type: 'unread', count });
    expect(isRelaybirdMessage(unread(0))).toBe(true);
    expect(isRelaybirdMessage(unread(7))).toBe(true);
    expect(isRelaybirdMessage(unread(-1))).toBe(false);
    expect(isRelaybirdMessage(unread(1.5))).toBe(false);
    expect(isRelaybirdMessage(unread(Number.NaN))).toBe(false);
    expect(isRelaybirdMessage(unread(Number.POSITIVE_INFINITY))).toBe(false);
    expect(isRelaybirdMessage(unread(MAX_UNREAD_COUNT + 1))).toBe(false);
    expect(isRelaybirdMessage(unread('3'))).toBe(false);
    expect(isRelaybirdMessage({ source: PROTOCOL_SOURCE, type: 'unread' })).toBe(false);
  });

  it('RF-WID-03 resize needs a known mode', () => {
    const resize = (mode: unknown) => ({ source: PROTOCOL_SOURCE, type: 'resize', mode });
    expect(isRelaybirdMessage(resize('panel'))).toBe(true);
    expect(isRelaybirdMessage(resize('full'))).toBe(true);
    expect(isRelaybirdMessage(resize('huge'))).toBe(false);
    expect(isRelaybirdMessage(resize(undefined))).toBe(false);
  });

  it('RF-WID-03 init needs a bounded key and page address', () => {
    const init = (publicKey: unknown, pageUrl: unknown) => ({
      source: PROTOCOL_SOURCE,
      type: 'init',
      publicKey,
      pageUrl,
    });
    expect(isRelaybirdMessage(init('pk_live_abc', 'https://customer.example/pricing'))).toBe(true);
    expect(isRelaybirdMessage(init('', 'https://customer.example/'))).toBe(false);
    expect(isRelaybirdMessage(init('pk_live_abc', ''))).toBe(false);
    expect(isRelaybirdMessage(init('k'.repeat(MAX_PUBLIC_KEY_LENGTH + 1), 'https://a.test/'))).toBe(
      false,
    );
    expect(isRelaybirdMessage(init('pk_live_abc', 'u'.repeat(MAX_PAGE_URL_LENGTH + 1)))).toBe(
      false,
    );
    expect(isRelaybirdMessage(init(1, 'https://a.test/'))).toBe(false);
  });

  it('RF-WID-02 the public key pattern accepts keys and rejects path tricks', () => {
    expect(PUBLIC_KEY_PATTERN.test('pk_live_Ab3dEfGhIjKlMnOpQrStUvWx')).toBe(true);
    expect(PUBLIC_KEY_PATTERN.test('')).toBe(false);
    expect(PUBLIC_KEY_PATTERN.test('pk/../config')).toBe(false);
    expect(PUBLIC_KEY_PATTERN.test('pk live')).toBe(false);
    expect(PUBLIC_KEY_PATTERN.test('k'.repeat(MAX_PUBLIC_KEY_LENGTH + 1))).toBe(false);
  });
});
