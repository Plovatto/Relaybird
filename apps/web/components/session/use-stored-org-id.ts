import { createStoredValueHook } from '@/lib/create-stored-value-hook';

export const CURRENT_ORG_STORAGE_KEY = 'current-org-id';

export const useStoredOrgId = createStoredValueHook<string | null>({
  key: CURRENT_ORG_STORAGE_KEY,
  parse: (stored) => stored,
  serialize: (id) => id ?? '',
  serverValue: null,
});
