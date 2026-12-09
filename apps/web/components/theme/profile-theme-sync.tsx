'use client';

import { useTheme } from 'next-themes';
import { useEffect, useRef } from 'react';
import { useSession } from '@/components/session/session-context';

export function ProfileThemeSync() {
  const { user } = useSession();
  const { setTheme } = useTheme();
  const appliedTheme = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (appliedTheme.current === user.theme) {
      return;
    }
    appliedTheme.current = user.theme;
    setTheme(user.theme);
  }, [user.theme, setTheme]);

  return null;
}
