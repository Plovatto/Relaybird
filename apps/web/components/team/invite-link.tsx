'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { LuCheck, LuClipboardCopy } from 'react-icons/lu';
import { TextField } from '@/components/forms/text-field';

type InviteLinkProps = Readonly<{ url: string }>;

export function InviteLink({ url }: InviteLinkProps) {
  const t = useTranslations('Invites');
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground text-sm">{t('linkDescription')}</p>
      <TextField
        label={t('linkLabel')}
        value={url}
        readOnly
        hint={t('linkWarning')}
        onFocus={(event) => event.target.select()}
      />
      <button
        type="button"
        onClick={() => void copy()}
        className="border-border bg-background hover:bg-muted focus-visible:ring-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        {copied ? (
          <LuCheck aria-hidden="true" className="size-4" />
        ) : (
          <LuClipboardCopy aria-hidden="true" className="size-4" />
        )}
        <span>{t('copy')}</span>
      </button>
      <p role="status" className="text-muted-foreground min-h-5 text-sm">
        {copied ? t('copied') : copyFailed ? t('copyFailed') : ''}
      </p>
    </div>
  );
}
