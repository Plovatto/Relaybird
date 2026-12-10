'use client';

import { toSafeHref } from '@relaybird/embed/markdown';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, useState } from 'react';
import { usePopupMenu } from '@/components/app-shell/use-popup-menu';
import type { PlaygroundResult } from '@/lib/api/assistant';
import { cn } from '@/lib/cn';

export type Citation = PlaygroundResult['citations'][number];

const LINK_SELECTOR = 'a[href]';
const POPOVER_WIDTH_PX = 288;

type CitationMarkerProps = Readonly<{ citation: Citation }>;

export function CitationMarker({ citation }: CitationMarkerProps) {
  const t = useTranslations('Playground.citation');
  const [alignEnd, setAlignEnd] = useState(false);
  const popup = usePopupMenu<HTMLSpanElement, HTMLSpanElement>(LINK_SELECTOR);
  const { menuId, open, close, toggle, rootRef, buttonRef, menuRef, onMenuKeyDown } = popup;
  const href = citation.sourceUrl === null ? undefined : toSafeHref(citation.sourceUrl);

  const onToggle = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      setAlignEnd(rect.left + POPOVER_WIDTH_PX > window.innerWidth);
    }
    toggle();
  };

  const onButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!open) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === 'Tab') {
      close(false);
    }
  };

  return (
    <span ref={rootRef} className="relative inline-block">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={onToggle}
        onKeyDown={onButtonKeyDown}
        className="bg-muted text-foreground hover:bg-border focus-visible:ring-ring mx-0.5 inline-flex min-h-6 min-w-6 items-center justify-center rounded-md px-1 text-xs font-medium focus-visible:ring-2 focus-visible:outline-none"
      >
        [{citation.ordinal}]
        <span className="sr-only"> {t('label', { title: citation.title })}</span>
      </button>
      {open ? (
        <span
          ref={menuRef}
          id={menuId}
          role="dialog"
          aria-label={citation.title}
          onKeyDown={onMenuKeyDown}
          className={cn(
            'border-border bg-card text-foreground absolute top-full z-20 mt-1 flex w-72 max-w-[calc(100vw-3rem)] flex-col gap-2 rounded-md border p-3 text-start text-sm font-normal shadow-md',
            alignEnd ? 'end-0' : 'start-0',
          )}
        >
          <span className="font-semibold break-words">{citation.title}</span>
          <span className="text-muted-foreground line-clamp-6 break-words whitespace-pre-wrap">
            {citation.snippet}
          </span>
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="focus-visible:ring-ring self-start rounded-sm font-medium underline underline-offset-2 focus-visible:ring-2 focus-visible:outline-none"
            >
              {t('openSource')}
              <span className="sr-only"> {t('newTab')}</span>
            </a>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
