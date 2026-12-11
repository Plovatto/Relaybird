'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { MAIN_CONTENT_ID } from '@/components/layout/skip-link';
import { NoOrganizationState } from '@/components/organization/no-organization-state';
import { useSession } from '@/components/session/session-context';
import { usePathname } from '@/i18n/navigation';
import { DemoBanner } from './demo-banner';
import { isAccountPage } from './nav-items';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';
import { useSidebarCollapsed } from './use-sidebar-collapsed';

const DESKTOP_QUERY = '(min-width: 48rem)';

export function AppShell({ children }: Readonly<{ children: ReactNode }>) {
  const pathname = usePathname();
  const { memberships } = useSession();
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [open, setOpen] = useState(false);
  const [trackedPathname, setTrackedPathname] = useState(pathname);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const hasOpened = useRef(false);

  if (trackedPathname !== pathname) {
    setTrackedPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (open) {
      hasOpened.current = true;
      closeButtonRef.current?.focus();
    } else if (hasOpened.current) {
      hasOpened.current = false;
      menuButtonRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => {
      if (query.matches) {
        setOpen(false);
      }
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return (
    <div className="bg-background text-foreground flex min-h-dvh">
      <Sidebar
        collapsed={collapsed}
        open={open}
        closeButtonRef={closeButtonRef}
        onClose={() => setOpen(false)}
        onToggleCollapsed={() => setCollapsed(!collapsed)}
      />
      {open ? (
        <div
          aria-hidden="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
        />
      ) : undefined}
      <div inert={open} className="flex min-w-0 flex-1 flex-col">
        <Topbar menuOpen={open} menuButtonRef={menuButtonRef} onOpenMenu={() => setOpen(true)} />
        <main
          id={MAIN_CONTENT_ID}
          tabIndex={-1}
          className="flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8"
        >
          <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-6">
            <DemoBanner />
            {memberships.length === 0 && !isAccountPage(pathname) ? (
              <NoOrganizationState />
            ) : (
              children
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
