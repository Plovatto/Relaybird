'use client';

import { useTranslations } from 'next-intl';
import type { RefObject } from 'react';
import { LuMenu } from 'react-icons/lu';
import { AccountMenu } from './account-menu';
import { BrandLink } from './brand-link';
import { PresenceIndicatorPlaceholder } from './placeholders';
import { SIDEBAR_ID } from './sidebar';

type TopbarProps = Readonly<{
  menuOpen: boolean;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
  onOpenMenu: () => void;
}>;

export function Topbar({ menuOpen, menuButtonRef, onOpenMenu }: TopbarProps) {
  const t = useTranslations('AppShell');

  return (
    <header className="border-border bg-background/95 supports-[backdrop-filter]:bg-background/80 sticky top-0 z-20 flex h-14 items-center gap-1 border-b px-2 backdrop-blur sm:px-4 lg:px-6">
      <button
        ref={menuButtonRef}
        type="button"
        onClick={onOpenMenu}
        aria-expanded={menuOpen}
        aria-controls={SIDEBAR_ID}
        className="hover:bg-muted focus-visible:ring-ring inline-flex size-11 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:outline-none md:hidden"
      >
        <LuMenu aria-hidden="true" className="size-6" />
        <span className="sr-only">{t('menuOpen')}</span>
      </button>
      <BrandLink className="px-1 md:hidden" />
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <PresenceIndicatorPlaceholder />
        <AccountMenu />
      </div>
    </header>
  );
}
