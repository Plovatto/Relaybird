'use client';

import { useTranslations } from 'next-intl';
import type { RefObject } from 'react';
import { LuPanelLeftClose, LuPanelLeftOpen, LuX } from 'react-icons/lu';
import { membershipCan, useCurrentOrg } from '@/components/session/session-context';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { isNavItemActive, navItems } from './nav-items';
import { OrganizationSwitcher } from './organization-switcher';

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
  const tBrand = useTranslations('Brand');
  const pathname = usePathname();
  const currentOrg = useCurrentOrg();
  const visibleItems = navItems.filter(
    (item) => item.permission === undefined || membershipCan(currentOrg, item.permission),
  );
  const ToggleIcon = collapsed ? LuPanelLeftOpen : LuPanelLeftClose;

  return (
    <div
      id={SIDEBAR_ID}
      data-collapsed={collapsed}
      data-open={open}
      className={cn(
        'border-border bg-card fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85vw] flex-col gap-4 border-r p-3 transition-transform duration-200 motion-reduce:transition-none',
        'md:sticky md:top-0 md:z-auto md:h-dvh md:max-w-none md:shrink-0 md:translate-x-0 md:transition-[width]',
        collapsed ? 'md:w-[4.5rem]' : 'md:w-64',
        !open &&
          'max-md:invisible max-md:-translate-x-full max-md:transition-[transform,visibility]',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/app"
          className={cn(
            'flex min-h-11 items-center gap-3 rounded-md px-2 text-lg font-semibold tracking-tight',
            collapsed && 'md:w-full md:justify-center md:px-0',
            focusRing,
          )}
        >
          <span
            aria-hidden="true"
            className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-md text-base"
          >
            {tBrand('initial')}
          </span>
          <span className={cn(collapsed && 'md:sr-only')}>{tBrand('name')}</span>
        </Link>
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

      <nav aria-label={t('navigation')} className="flex-1 overflow-y-auto">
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
                    'flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
                    collapsed && 'md:justify-center md:px-0',
                    active
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    focusRing,
                  )}
                >
                  <Icon aria-hidden="true" className="size-5 shrink-0" />
                  <span className={cn(collapsed && 'md:sr-only')}>{label}</span>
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
          'text-muted-foreground hover:bg-muted hover:text-foreground hidden min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium md:flex',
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
