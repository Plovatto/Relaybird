'use client';

import { useCallback, useRef, useState } from 'react';
import { useUploadDocument } from '@/lib/api/documents';

export type UploadPhase = 'waiting' | 'uploading' | 'queued' | 'failed';

export type UploadEntry = Readonly<{
  id: string;
  name: string;
  sizeBytes: number;
  phase: UploadPhase;
  error?: unknown;
}>;

type PendingUpload = Readonly<{ id: string; file: File }>;

const isFinished = ({ phase }: UploadEntry) => phase === 'queued' || phase === 'failed';

export function useUploadQueue(orgId: string) {
  const { mutateAsync } = useUploadDocument(orgId);
  const [entries, setEntries] = useState<readonly UploadEntry[]>([]);
  const pendingRef = useRef<PendingUpload[]>([]);
  const runningRef = useRef(false);
  const counterRef = useRef(0);

  const update = useCallback((id: string, changes: Partial<UploadEntry>) => {
    setEntries((current) =>
      current.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry)),
    );
  }, []);

  const drain = useCallback(async () => {
    if (runningRef.current) {
      return;
    }
    runningRef.current = true;
    for (let next = pendingRef.current.shift(); next; next = pendingRef.current.shift()) {
      update(next.id, { phase: 'uploading' });
      try {
        await mutateAsync(next.file);
        update(next.id, { phase: 'queued' });
      } catch (error) {
        update(next.id, { phase: 'failed', error });
      }
    }
    runningRef.current = false;
  }, [mutateAsync, update]);

  const add = useCallback(
    (files: readonly File[]) => {
      const added = files.map((file) => {
        counterRef.current += 1;
        return { id: `upload-${counterRef.current}`, file };
      });
      pendingRef.current.push(...added);
      setEntries((current) => [
        ...current,
        ...added.map(({ id, file }) => ({
          id,
          name: file.name,
          sizeBytes: file.size,
          phase: 'waiting' as const,
        })),
      ]);
      void drain();
    },
    [drain],
  );

  const clearFinished = useCallback(() => {
    setEntries((current) => current.filter((entry) => !isFinished(entry)));
  }, []);

  return { entries, add, clearFinished, hasFinished: entries.some(isFinished) };
}
