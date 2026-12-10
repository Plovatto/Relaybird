'use client';

import { useTranslations } from 'next-intl';
import { type ChangeEvent, type DragEvent, useRef, useState } from 'react';
import { LuUpload } from 'react-icons/lu';
import { controlClassName } from '@/components/team/control-class-name';
import { cn } from '@/lib/cn';

const ACCEPTED_EXTENSIONS = '.pdf,.docx,.txt,.md';

const MESSAGE_KEYS = {
  multiple: {
    title: 'title',
    dropText: 'dropText',
    dropActive: 'dropActive',
    choose: 'choose',
  },
  single: {
    title: 'titleSingle',
    dropText: 'dropTextSingle',
    dropActive: 'dropActiveSingle',
    choose: 'chooseSingle',
  },
} as const;

type UploadDropzoneProps = Readonly<{
  onFiles: (files: File[]) => void;
  single?: boolean;
  disabled?: boolean;
}>;

export function UploadDropzone({ onFiles, single = false, disabled = false }: UploadDropzoneProps) {
  const t = useTranslations('Knowledge.upload');
  const keys = MESSAGE_KEYS[single ? 'single' : 'multiple'];
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function submit(list: FileList | null) {
    const files = Array.from(list ?? []).slice(0, single ? 1 : undefined);
    if (files.length > 0 && !disabled) {
      onFiles(files);
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    submit(event.target.files);
    event.target.value = '';
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(!disabled);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    const next = event.relatedTarget;
    if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
      setDragging(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    submit(event.dataTransfer.files);
  }

  return (
    <div
      role="group"
      aria-label={t(keys.title)}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'border-border bg-card flex flex-col items-center gap-2 rounded-xl border border-dashed p-5 text-center sm:p-6',
        dragging && 'border-primary bg-muted',
      )}
    >
      <LuUpload aria-hidden="true" className="text-muted-foreground size-6" />
      <p className="text-foreground text-sm font-medium">
        {dragging ? t(keys.dropActive) : t(keys.dropText)}
      </p>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className={`${controlClassName} px-4 font-medium disabled:opacity-60`}
      >
        {t(keys.choose)}
      </button>
      <p className="text-muted-foreground text-xs">{t('hint')}</p>
      <input
        ref={inputRef}
        type="file"
        multiple={!single}
        hidden
        tabIndex={-1}
        disabled={disabled}
        accept={ACCEPTED_EXTENSIONS}
        aria-label={t(keys.choose)}
        onChange={handleChange}
      />
    </div>
  );
}
