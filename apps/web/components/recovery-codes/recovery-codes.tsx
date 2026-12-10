'use client';

import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { LuCheck, LuClipboardCopy, LuDownload } from 'react-icons/lu';
import { cn } from '@/lib/cn';
import { downloadTextFile } from './download-text-file';

export const RECOVERY_CODES_FILENAME = 'relaybird-recovery-codes.txt';

const actionClassName =
  'border-border bg-background text-foreground hover:bg-muted focus-visible:ring-ring inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none';

type RecoveryCodesProps = Readonly<{
  codes: readonly string[];
  saved: boolean;
  onSavedChange: (saved: boolean) => void;
  className?: string;
}>;

export function RecoveryCodes({ codes, saved, onSavedChange, className }: RecoveryCodesProps) {
  const t = useTranslations('RecoveryCodes');
  const checkboxId = useId();
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(codes.join('\n'));
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  };

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <p className="text-muted-foreground text-sm">{t('description')}</p>
      <ol
        aria-label={t('listLabel')}
        className="border-border bg-muted grid grid-cols-1 gap-2 rounded-md border p-4 font-mono text-base sm:grid-cols-2"
      >
        {codes.map((code) => (
          <li key={code} className="text-foreground tracking-wider select-all">
            {code}
          </li>
        ))}
      </ol>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="button" onClick={copyAll} className={actionClassName}>
          {copied ? (
            <LuCheck aria-hidden="true" className="size-4" />
          ) : (
            <LuClipboardCopy aria-hidden="true" className="size-4" />
          )}
          <span>{t('copy')}</span>
        </button>
        <button
          type="button"
          onClick={() => downloadTextFile(RECOVERY_CODES_FILENAME, `${codes.join('\n')}\n`)}
          className={actionClassName}
        >
          <LuDownload aria-hidden="true" className="size-4" />
          {t('download')}
        </button>
      </div>
      <p role="status" className="text-muted-foreground min-h-5 text-sm">
        {copied ? t('copied') : copyFailed ? t('copyFailed') : ''}
      </p>
      <div className="flex items-start gap-3">
        <input
          id={checkboxId}
          type="checkbox"
          checked={saved}
          onChange={(event) => onSavedChange(event.target.checked)}
          className="accent-primary focus-visible:ring-ring mt-0.5 size-5 shrink-0 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        />
        <label htmlFor={checkboxId} className="text-foreground text-sm font-medium">
          {t('saved')}
        </label>
      </div>
    </div>
  );
}
