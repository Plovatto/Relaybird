'use client';

import type { ReactNode } from 'react';
import { useSession } from './session-context';

export function HideForDemo({ children }: Readonly<{ children: ReactNode }>) {
  return useSession().user.isDemo ? null : children;
}
