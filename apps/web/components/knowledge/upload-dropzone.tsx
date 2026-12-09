'use client';

import { useTranslations } from 'next-intl';
import { type ChangeEvent, type DragEvent, useRef, useState } from 'react';
import { LuUpload } from 'react-icons/lu';
import { controlClassName } from '@/components/team/control-class-name';
import { cn } from '@/lib/cn';

const ACCEPTED_EXTENSIONS = '.pdf,.docx,.txt,.md';

type UploadDropzoneProps = Readonly<{
  onFiles: (files: File[]) => void;
}>;

export function UploadDropzone({ onFiles }: UploadDropzoneProps) {
  const t = useTranslations('Knowledge.upload');
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function submit(list: FileList | null) {
    const files = Array.from(list ?? []);
    if (files.length > 0) {
      onFiles(files);
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    submit(event.target.files);
    event.target.value = '';
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(true);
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
      aria-label={t('title')}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'border-border bg-card flex flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-center',
        dragging && 'border-primary bg-muted',
      )}
    >
      <LuUpload aria-hidden="true" className="text-muted-foreground size-6" />
      <p className="text-sm">{dragging ? t('dropActive') : t('dropText')}</p>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={`${controlClassName} px-4 font-medium`}
      >
        {t('choose')}
      </button>
      <p className="text-muted-foreground text-xs">{t('hint')}</p>
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        tabIndex={-1}
        accept={ACCEPTED_EXTENSIONS}
        aria-label={t('choose')}
        onChange={handleChange}
      />
    </div>
  );
}
