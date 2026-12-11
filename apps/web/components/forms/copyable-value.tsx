'use client';

import { useState } from 'react';
import { LuCheck, LuClipboardCopy } from 'react-icons/lu';
import { TextField } from './text-field';

type CopyableValueProps = Readonly<{
  value: string;
  label: string;
  hint: string;
  description?: string;
  copyLabel: string;
  copiedLabel: string;
  copyFailedLabel: string;
}>;

export function CopyableValue({
  value,
  label,
  hint,
  description,
  copyLabel,
  copiedLabel,
  copyFailedLabel,
}: CopyableValueProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
      <TextField
        label={label}
        value={value}
        readOnly
        spellCheck={false}
        hint={hint}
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
        <span>{copyLabel}</span>
      </button>
      <p role="status" className="text-muted-foreground min-h-5 text-sm">
        {copied ? copiedLabel : copyFailed ? copyFailedLabel : ''}
      </p>
    </div>
  );
}
