type TokenStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function tokenStorageKey(publicKey: string): string {
  return `relaybird:${publicKey}:token`;
}

function browserStorage(): TokenStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function createTokenStore(
  publicKey: string,
  storage: TokenStorage | null = browserStorage(),
) {
  const key = tokenStorageKey(publicKey);
  let memory: string | null = null;

  return {
    get(): string | null {
      try {
        return storage?.getItem(key) ?? memory;
      } catch {
        return memory;
      }
    },

    set(token: string): void {
      memory = token;
      try {
        storage?.setItem(key, token);
      } catch {
        return;
      }
    },

    clear(): void {
      memory = null;
      try {
        storage?.removeItem(key);
      } catch {
        return;
      }
    },
  };
}

export type TokenStore = ReturnType<typeof createTokenStore>;
