'use client';

import { useTranslations } from 'next-intl';
import { type KeyboardEvent, useId, useRef, useState } from 'react';
import { RelaybirdMark } from '@/components/brand/relaybird-mark';
import { primaryButtonClassName } from '@/components/forms/button-styles';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { headerLinks, loginLink, startFreeLink } from '@/lib/site-links';
import { LocaleSwitcher } from './locale-switcher';

const navLinkClassName =
  'text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none aria-[current=page]:text-foreground';

export function SiteHeader() {
  const t = useTranslations('Brand');
  const tNav = useTranslations('Nav');
  const pathname = usePathname();
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const links = [...headerLinks, loginLink];

  const currentFor = (href: string) => (pathname === href ? 'page' : undefined);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape' && open) {
      event.stopPropagation();
      setOpen(false);
      menuButtonRef.current?.focus();
    }
  };

  return (
    <header className="border-border bg-background border-b" onKeyDown={onKeyDown}>
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:px-6 sm:py-3">
        <Link
          href="/"
          className="focus-visible:ring-ring inline-flex min-h-11 min-w-0 items-center gap-2 rounded-md text-lg font-semibold tracking-tight focus-visible:ring-2 focus-visible:outline-none"
        >
          <RelaybirdMark />
          <span className="truncate max-sm:sr-only">{t('name')}</span>
        </Link>
        <nav aria-label={tNav('label')} className="hidden items-center gap-1 sm:flex">
          {links.map((link) => (
            <Link
              key={link.key}
              href={link.href}
              aria-current={currentFor(link.href)}
              className={navLinkClassName}
            >
              {tNav(link.key)}
            </Link>
          ))}
          <Link href={startFreeLink.href} className={cn(primaryButtonClassName, 'ml-1')}>
            {tNav(startFreeLink.key)}
          </Link>
        </nav>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <LocaleSwitcher compact />
          <ThemeSwitcher hideLabel compact />
          <button
            ref={menuButtonRef}
            type="button"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((value) => !value)}
            className="border-border bg-card text-foreground hover:bg-muted focus-visible:ring-ring inline-flex min-h-11 items-center rounded-md border px-3 text-sm font-medium focus-visible:ring-2 focus-visible:outline-none sm:hidden"
          >
            {tNav('menu')}
          </button>
        </div>
        <div id={menuId} hidden={!open} className="basis-full sm:hidden">
          <nav aria-label={tNav('label')} className="flex flex-col gap-1 pb-2">
            {links.map((link) => (
              <Link
                key={link.key}
                href={link.href}
                aria-current={currentFor(link.href)}
                onClick={() => setOpen(false)}
                className={navLinkClassName}
              >
                {tNav(link.key)}
              </Link>
            ))}
            <Link
              href={startFreeLink.href}
              onClick={() => setOpen(false)}
              className={primaryButtonClassName}
            >
              {tNav(startFreeLink.key)}
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
