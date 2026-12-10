'use client';

import { useTranslations } from 'next-intl';
import { type RefObject, useRef } from 'react';
import { LuPanelLeftClose, LuPanelLeftOpen, LuX } from 'react-icons/lu';
import { membershipCan, useCurrentOrg } from '@/components/session/session-context';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { BrandLink } from './brand-link';
import { isNavItemActive, navItems } from './nav-items';
import { OrganizationSwitcher } from './organization-switcher';
import { useFocusTrap } from './use-focus-trap';

export const SIDEBAR_ID = 'app-sidebar';

const focusRing = 'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none';

type SidebarProps = Readonly<{
  collapsed: boolean;
  open: boolean;
  closeButtonRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onToggleCollapsed: () => void;
}>;

export function Sidebar({
  collapsed,
  open,
  closeButtonRef,
  onClose,
  onToggleCollapsed,
}: SidebarProps) {
  const t = useTranslations('AppShell');
  const tNav = useTranslations('AppNav');
  const pathname = usePathname();
  const currentOrg = useCurrentOrg();
  const visibleItems = navItems.filter(
    (item) => item.permission === undefined || membershipCan(currentOrg, item.permission),
  );
  const ToggleIcon = collapsed ? LuPanelLeftOpen : LuPanelLeftClose;
  const containerRef = useRef<HTMLDivElement>(null);
  useFocusTrap(containerRef, open);

  return (
    <div
      ref={containerRef}
      id={SIDEBAR_ID}
      data-collapsed={collapsed}
      data-open={open}
      role={open ? 'dialog' : undefined}
      aria-modal={open ? true : undefined}
      aria-label={open ? t('navigation') : undefined}
      className={cn(
        'border-border bg-card fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85vw] flex-col gap-4 border-r p-3 shadow-xl transition-transform duration-200 motion-reduce:transition-none md:shadow-none',
        'md:sticky md:top-0 md:z-auto md:h-dvh md:max-w-none md:shrink-0 md:translate-x-0 md:transition-[width]',
        collapsed ? 'md:w-[4.5rem]' : 'md:w-64',
        !open &&
          'max-md:invisible max-md:-translate-x-full max-md:transition-[transform,visibility]',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <BrandLink collapsed={collapsed} />
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          className={cn(
            'text-muted-foreground hover:text-foreground inline-flex size-11 shrink-0 items-center justify-center rounded-md md:hidden',
            focusRing,
          )}
        >
          <LuX aria-hidden="true" className="size-5" />
          <span className="sr-only">{t('menuClose')}</span>
        </button>
      </div>

      <OrganizationSwitcher collapsed={collapsed} />

      <nav aria-label={t('navigation')} className="-mx-1 flex-1 overflow-y-auto px-1">
        <ul className="flex flex-col gap-1">
          {visibleItems.map((item) => {
            const active = isNavItemActive(item, pathname);
            const label = tNav(item.key);
            const Icon = item.icon;

            return (
              <li key={item.key}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  title={collapsed ? label : undefined}
                  className={cn(
                    'relative flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
                    collapsed && 'md:justify-center md:px-0',
                    active
                      ? 'bg-primary/10 text-primary before:bg-primary before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    focusRing,
                  )}
                >
                  <Icon aria-hidden="true" className="size-5 shrink-0" />
                  <span className={cn('truncate', collapsed && 'md:sr-only')}>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <button
        type="button"
        onClick={onToggleCollapsed}
        title={collapsed ? t('sidebarExpand') : t('sidebarCollapse')}
        className={cn(
          'text-muted-foreground hover:bg-muted hover:text-foreground hidden min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors md:flex',
          collapsed && 'md:justify-center md:px-0',
          focusRing,
        )}
      >
        <ToggleIcon aria-hidden="true" className="size-5 shrink-0" />
        <span className={cn(collapsed && 'md:sr-only')}>
          {collapsed ? t('sidebarExpand') : t('sidebarCollapse')}
        </span>
      </button>
    </div>
  );
}
