import { createStoredValueHook } from '@/lib/create-stored-value-hook';

export const SIDEBAR_STORAGE_KEY = 'sidebar-collapsed';

export const useSidebarCollapsed = createStoredValueHook({
  key: SIDEBAR_STORAGE_KEY,
  parse: (stored) => stored === 'true',
  serialize: String,
  serverValue: false,
});
