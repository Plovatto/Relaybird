import { useCallback, useSyncExternalStore } from 'react';

export const SIDEBAR_STORAGE_KEY = 'sidebar-collapsed';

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
  return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
}

function getServerSnapshot() {
  return false;
}

export function useSidebarCollapsed() {
  const collapsed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setCollapsed = useCallback((value: boolean) => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(value));
    listeners.forEach((listener) => listener());
  }, []);

  return [collapsed, setCollapsed] as const;
}
