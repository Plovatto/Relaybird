import { newClientId } from '../src/chat/client-id';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('client id', () => {
  it('RF-WID-05 uses randomUUID when the browser offers it', () => {
    vi.stubGlobal('crypto', { randomUUID: () => 'from-random-uuid' });

    expect(newClientId()).toBe('from-random-uuid');
  });

  it('RF-WID-05 builds a version 4 id from random bytes on an insecure host page', () => {
    vi.stubGlobal('crypto', {
      getRandomValues: (array: Uint8Array) => {
        array.fill(255);
        return array;
      },
    });

    expect(newClientId()).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
  });

  it('RF-WID-05 the fallback ids are valid and different', () => {
    const real = globalThis.crypto;
    vi.stubGlobal('crypto', {
      getRandomValues: (array: Uint8Array<ArrayBuffer>) => real.getRandomValues(array),
    });

    const ids = Array.from({ length: 20 }, () => newClientId());

    for (const id of ids) {
      expect(id).toMatch(UUID_V4);
    }
    expect(new Set(ids).size).toBe(ids.length);
  });
});
