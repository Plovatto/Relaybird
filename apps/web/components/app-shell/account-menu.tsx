'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { LuCircleUser } from 'react-icons/lu';
import { Link, useRouter } from '@/i18n/navigation';
import { apiClient } from '@/lib/api/client';
import { unwrapEmpty } from '@/lib/api/unwrap';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { useMe } from '@/lib/api/use-me';

const ITEM_SELECTOR = '[role="menuitem"]';

const itemClass =
  'hover:bg-muted focus-visible:bg-muted flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm focus-visible:outline-none';

export function AccountMenu() {
  const t = useTranslations('AppShell');
  const getMessage = useApiErrorMessage();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data } = useMe();
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [focusLast, setFocusLast] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const logout = useMutation({
    mutationFn: async () => unwrapEmpty(await apiClient.POST('/api/auth/logout')),
    onSuccess: () => {
      queryClient.clear();
      router.push('/login');
    },
  });

  const getItems = () =>
    Array.from(menuRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? []);

  const close = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) {
      buttonRef.current?.focus();
    }
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    const items = getItems();
    (focusLast ? items[items.length - 1] : items[0])?.focus();
  }, [open, focusLast]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const onButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setFocusLast(event.key === 'ArrowUp');
      setOpen(true);
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = getItems();
    const index = items.findIndex((item) => item === document.activeElement);
    const move = (target: number) => {
      event.preventDefault();
      items[(target + items.length) % items.length]?.focus();
    };
    switch (event.key) {
      case 'ArrowDown':
        move(index + 1);
        break;
      case 'ArrowUp':
        move(index - 1);
        break;
      case 'Home':
        move(0);
        break;
      case 'End':
        move(items.length - 1);
        break;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        close(true);
        break;
      case 'Tab':
        close(false);
        break;
    }
  };

  const toggle = () => {
    setFocusLast(false);
    setOpen((value) => !value);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={toggle}
        onKeyDown={onButtonKeyDown}
        className="hover:bg-muted focus-visible:ring-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-2 focus-visible:ring-2 focus-visible:outline-none"
      >
        <LuCircleUser aria-hidden="true" className="size-6" />
        <span className="sr-only">{t('account')}</span>
      </button>
      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={t('account')}
          onKeyDown={onMenuKeyDown}
          className="border-border bg-card absolute right-0 z-30 mt-1 flex w-56 flex-col gap-1 rounded-md border p-1 shadow-md"
        >
          {data ? (
            <p className="text-muted-foreground truncate px-3 py-2 text-sm" role="none">
              {data.user.name}
            </p>
          ) : null}
          <Link
            href="/app/account"
            role="menuitem"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className={itemClass}
          >
            {t('accountLink')}
          </Link>
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
            className={itemClass}
          >
            {t('logout')}
          </button>
          {logout.isError ? (
            <p role="alert" className="px-3 py-2 text-sm text-red-700 dark:text-red-300">
              {getMessage(logout.error)}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
