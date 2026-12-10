'use client';

import { useCallback, useSyncExternalStore } from 'react';

type StoredValueOptions<Value> = Readonly<{
  key: string;
  parse: (stored: string | null) => Value;
  serialize: (value: Value) => string;
  serverValue: Value;
}>;

export function createStoredValueHook<Value>({
  key,
  parse,
  serialize,
  serverValue,
}: StoredValueOptions<Value>) {
  const listeners = new Set<() => void>();

  function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener('storage', listener);

    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', listener);
    };
  }

  function getSnapshot() {
    return parse(localStorage.getItem(key));
  }

  function getServerSnapshot() {
    return serverValue;
  }

  return function useStoredValue() {
    const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    const setValue = useCallback((next: Value) => {
      localStorage.setItem(key, serialize(next));
      listeners.forEach((listener) => listener());
    }, []);

    return [value, setValue] as const;
  };
}
