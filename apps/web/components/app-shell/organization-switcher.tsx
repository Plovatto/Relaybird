'use client';

import { useTranslations } from 'next-intl';
import { LuBuilding2, LuCheck, LuChevronsUpDown } from 'react-icons/lu';
import { useSession } from '@/components/session/session-context';
import { cn } from '@/lib/cn';
import { usePopupMenu } from './use-popup-menu';

const OPTION_SELECTOR = '[role="option"]';

export function OrganizationSwitcher({ collapsed }: Readonly<{ collapsed: boolean }>) {
  const t = useTranslations('AppShell');
  const tRoles = useTranslations('Roles');
  const { memberships, currentMembership, switchOrganization } = useSession();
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
  } = usePopupMenu(OPTION_SELECTOR);
  const name = currentMembership?.organization.name ?? t('noOrganization');

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={t('organizationButton', { name })}
        title={collapsed ? name : undefined}
        onClick={toggle}
        onKeyDown={onButtonKeyDown}
        className={cn(
          'border-border hover:bg-muted focus-visible:ring-ring flex min-h-11 w-full items-center gap-3 rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none',
          collapsed && 'md:justify-center md:px-0',
        )}
      >
        <LuBuilding2 aria-hidden="true" className="size-5 shrink-0" />
        <span className={cn('flex-1 truncate text-left', collapsed && 'md:sr-only')}>{name}</span>
        <LuChevronsUpDown
          aria-hidden="true"
          className={cn('size-4 shrink-0', collapsed && 'md:hidden')}
        />
      </button>
      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          role="listbox"
          aria-label={t('organizationList')}
          onKeyDown={onMenuKeyDown}
          className="border-border bg-card absolute top-full left-0 z-30 mt-1 flex min-w-56 flex-col gap-1 rounded-md border p-1 shadow-md"
        >
          {memberships.map(({ organization, role }) => {
            const selected = organization.id === currentMembership?.organization.id;

            return (
              <button
                key={organization.id}
                type="button"
                role="option"
                aria-selected={selected}
                tabIndex={-1}
                onClick={() => {
                  switchOrganization(organization.id);
                  close(true);
                }}
                className="hover:bg-muted focus-visible:bg-muted flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-left text-sm focus-visible:outline-none"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{organization.name}</span>
                  <span className="text-muted-foreground text-xs">{tRoles(role)}</span>
                </span>
                {selected ? <LuCheck aria-hidden="true" className="size-4 shrink-0" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
