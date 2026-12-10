'use client';

import { useCallback, useState } from 'react';

type CopyStatus = 'idle' | 'copied' | 'failed';

export function useCopyToClipboard() {
  const [status, setStatus] = useState<CopyStatus>('idle');

  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }, []);

  return { status, copy };
}
