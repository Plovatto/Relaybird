'use client';

import { useTranslations } from 'next-intl';
import { controlClassName } from '@/components/team/control-class-name';
import { UploadError } from './upload-error';
import { useFormatBytes } from './use-format-bytes';
import type { UploadEntry } from './use-upload-queue';

function UploadRow({ entry }: Readonly<{ entry: UploadEntry }>) {
  const t = useTranslations('Knowledge.upload');
  const formatBytes = useFormatBytes();

  return (
    <li className="flex flex-col gap-1 px-3 py-2 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 font-medium break-words">{entry.name}</span>
        <span className="text-muted-foreground shrink-0 text-xs">
          {formatBytes(entry.sizeBytes)}
        </span>
      </div>
      {entry.phase === 'failed' ? (
        <UploadError error={entry.error} />
      ) : (
        <p className="text-muted-foreground text-xs">{t(entry.phase)}</p>
      )}
    </li>
  );
}

type UploadQueueProps = Readonly<{
  entries: readonly UploadEntry[];
  hasFinished: boolean;
  onClearFinished: () => void;
}>;

export function UploadQueue({ entries, hasFinished, onClearFinished }: UploadQueueProps) {
  const t = useTranslations('Knowledge.upload');

  if (entries.length === 0) {
    return null;
  }

  return (
    <section aria-label={t('queueLabel')} className="flex flex-col gap-2">
      <ul className="border-border divide-border divide-y rounded-xl border">
        {entries.map((entry) => (
          <UploadRow key={entry.id} entry={entry} />
        ))}
      </ul>
      {hasFinished ? (
        <button
          type="button"
          onClick={onClearFinished}
          className={`${controlClassName} self-start px-4 font-medium`}
        >
          {t('clearFinished')}
        </button>
      ) : null}
    </section>
  );
}
