'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { LuCircleUser } from 'react-icons/lu';
import { useSession } from '@/components/session/session-context';
import { Link, useRouter } from '@/i18n/navigation';
import { apiClient } from '@/lib/api/client';
import { unwrapEmpty } from '@/lib/api/unwrap';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { menuItemClassName } from './menu-item-class-name';
import { usePopupMenu } from './use-popup-menu';

const ITEM_SELECTOR = '[role="menuitem"]';

export function AccountMenu() {
  const t = useTranslations('AppShell');
  const getMessage = useApiErrorMessage();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const {
    menuId,
    open,
    close,
    toggle,
    rootRef,
    buttonRef,
    menuRef,
    onButtonKeyDown,
    onMenuKeyDown,
  } = usePopupMenu(ITEM_SELECTOR);

  const logout = useMutation({
    mutationFn: async () => unwrapEmpty(await apiClient.POST('/api/auth/logout')),
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      router.push('/login');
    },
  });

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
        className="hover:bg-muted focus-visible:ring-ring inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-2 transition-colors focus-visible:ring-2 focus-visible:outline-none"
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
          <p className="text-muted-foreground truncate px-3 py-2 text-sm" role="none">
            {user.name}
          </p>
          <Link
            href="/app/account"
            role="menuitem"
            tabIndex={-1}
            onClick={() => close(false)}
            className={menuItemClassName}
          >
            {t('accountLink')}
          </Link>
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
            className={menuItemClassName}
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
