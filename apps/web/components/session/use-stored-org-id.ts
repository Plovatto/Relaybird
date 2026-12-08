import { useCallback, useSyncExternalStore } from 'react';

export const CURRENT_ORG_STORAGE_KEY = 'current-org-id';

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
  return localStorage.getItem(CURRENT_ORG_STORAGE_KEY);
}

function getServerSnapshot() {
  return null;
}

export function useStoredOrgId() {
  const storedId = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setStoredId = useCallback((id: string) => {
    localStorage.setItem(CURRENT_ORG_STORAGE_KEY, id);
    listeners.forEach((listener) => listener());
  }, []);

  return [storedId, setStoredId] as const;
}
