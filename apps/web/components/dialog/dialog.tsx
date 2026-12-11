'use client';

import { type ReactNode, useEffect, useId, useRef } from 'react';

type DialogProps = Readonly<{
  title: string;
  onClose: () => void;
  children: ReactNode;
}>;

export function Dialog({ title, onClose, children }: DialogProps) {
  const titleId = useId();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) {
      return;
    }
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) {
      dialog.showModal();
    }
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => {
      dialog.close();
      if (opener?.isConnected) {
        opener.focus();
      }
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="bg-card text-foreground border-border m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto overscroll-contain rounded-xl border p-5 shadow-lg backdrop:bg-black/50 sm:p-6"
    >
      <h2 id={titleId} className="mb-4 text-lg font-semibold text-balance">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
