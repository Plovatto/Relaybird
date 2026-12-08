'use client';

import { useTheme } from 'next-themes';
import { useEffect } from 'react';
import { useSession } from '@/components/session/session-context';

export function ProfileThemeSync() {
  const { user } = useSession();
  const { setTheme } = useTheme();

  useEffect(() => {
    setTheme(user.theme);
  }, [user.theme, setTheme]);

  return null;
}
