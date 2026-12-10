import { createTokenStore, tokenStorageKey } from '../src/chat/token-store';
import { memoryStorage } from './chat-doubles';
import { PUBLIC_KEY } from './fixtures';

describe('visitor token store', () => {
  it('PRIV-03 keeps the token under the only key the iframe uses', () => {
    const storage = memoryStorage();

    createTokenStore(PUBLIC_KEY, storage).set('vt_token');

    expect(tokenStorageKey(PUBLIC_KEY)).toBe(`relaybird:${PUBLIC_KEY}:token`);
    expect(storage.getItem(`relaybird:${PUBLIC_KEY}:token`)).toBe('vt_token');
  });

  it('RF-WID-04 reads back what an earlier visit stored and clears it', () => {
    const storage = memoryStorage({ [tokenStorageKey(PUBLIC_KEY)]: 'vt_earlier' });
    const store = createTokenStore(PUBLIC_KEY, storage);

    expect(store.get()).toBe('vt_earlier');
    store.clear();
    expect(store.get()).toBeNull();
    expect(storage.getItem(tokenStorageKey(PUBLIC_KEY))).toBeNull();
  });

  it('RF-WID-04 keeps the token in memory when the browser blocks storage', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    const store = createTokenStore(PUBLIC_KEY, blocked);

    store.set('vt_memory');
    expect(store.get()).toBe('vt_memory');
    store.clear();
    expect(store.get()).toBeNull();
  });

  it('RF-WID-04 works without any storage at all', () => {
    const store = createTokenStore(PUBLIC_KEY, null);

    expect(store.get()).toBeNull();
    store.set('vt_memory');
    expect(store.get()).toBe('vt_memory');
  });
});
