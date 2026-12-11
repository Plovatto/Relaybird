'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { LuCheck } from 'react-icons/lu';
import { ME_QUERY_KEY } from '@/lib/api/use-me';
import { useCurrentOrg } from '@/components/session/session-context';
import { cn } from '@/lib/cn';
import {
  applyPresenceUpdate,
  type PresenceStatus,
  presenceKey,
  usePresence,
} from '@/lib/api/presence';
import { useRealtimeEmit, useRealtimeEvent, useRealtimeStatus } from '@/lib/realtime/use-realtime';
import { menuItemClassName } from './menu-item-class-name';
import { usePopupMenu } from './use-popup-menu';

const ITEM_SELECTOR = '[role="menuitemradio"]';
const CHOICES = ['online', 'away'] as const;

const DOT_CLASS_NAMES: Record<PresenceStatus, string> = {
  online: 'bg-green-600 dark:bg-green-400',
  away: 'bg-amber-500',
  offline: 'bg-muted-foreground',
};

function PresenceDot({ status }: Readonly<{ status: PresenceStatus }>) {
  return (
    <span
      aria-hidden="true"
      className={cn('size-2.5 shrink-0 rounded-full', DOT_CLASS_NAMES[status])}
    />
  );
}

export function PresenceControl() {
  const t = useTranslations('Presence');
  const queryClient = useQueryClient();
  const currentOrg = useCurrentOrg();
  const orgId = currentOrg?.organization.id;
  const membershipId = currentOrg?.membershipId;
  const realtimeStatus = useRealtimeStatus();
  const { emit } = useRealtimeEmit();
  const presence = usePresence(orgId, realtimeStatus === 'connected');
  const { menuId, open, toggle, rootRef, buttonRef, menuRef, onButtonKeyDown, onMenuKeyDown } =
    usePopupMenu(ITEM_SELECTOR);

  useRealtimeEvent('presence:update', (update) => {
    if (orgId !== undefined) {
      applyPresenceUpdate(queryClient, orgId, update);
    }
  });

  useEffect(() => {
    const sessionAlive = queryClient.getQueryState(ME_QUERY_KEY)?.status === 'success';
    if (realtimeStatus === 'connected' && orgId !== undefined && sessionAlive) {
      queryClient.invalidateQueries({ queryKey: presenceKey(orgId) });
    }
  }, [realtimeStatus, orgId, queryClient]);

  const choose = useMutation({
    mutationFn: async (status: (typeof CHOICES)[number]) => {
      const ack = await emit('presence:set', { status });
      if (!ack.ok) {
        throw new Error(ack.code);
      }
      return status;
    },
    onSuccess: (status) => {
      if (orgId !== undefined && membershipId !== undefined) {
        applyPresenceUpdate(queryClient, orgId, { membershipId, status });
      }
    },
  });

  const items = presence.data?.items ?? [];
  const ownChoice = items.find((item) => item.membershipId === membershipId)?.status;
  const ownStatus: PresenceStatus =
    realtimeStatus !== 'connected' ? 'offline' : ownChoice === 'away' ? 'away' : 'online';
  const statusLabel = t(`status.${ownStatus}`);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title={t('button', { status: statusLabel })}
        onClick={toggle}
        onKeyDown={onButtonKeyDown}
        className="hover:bg-muted focus-visible:ring-ring flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-2 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
      >
        <PresenceDot status={ownStatus} />
        <span className="max-sm:sr-only">{statusLabel}</span>
        <span className="sr-only sm:hidden">{t('label')}</span>
      </button>
      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          onKeyDown={onMenuKeyDown}
          className="border-border bg-card absolute right-0 z-30 mt-1 flex w-64 flex-col gap-1 rounded-md border p-1 shadow-md"
        >
          <div role="menu" aria-label={t('choose')} className="flex flex-col gap-1">
            {CHOICES.map((choice) => (
              <button
                key={choice}
                type="button"
                role="menuitemradio"
                aria-checked={ownStatus === choice}
                tabIndex={-1}
                disabled={choose.isPending}
                onClick={() => choose.mutate(choice)}
                className={cn(menuItemClassName, 'justify-between gap-2')}
              >
                <span className="flex items-center gap-2">
                  <PresenceDot status={choice} />
                  {t(`status.${choice}`)}
                </span>
                {ownStatus === choice ? <LuCheck aria-hidden="true" className="size-4" /> : null}
              </button>
            ))}
          </div>
          {choose.isError ? (
            <p role="alert" className="px-3 py-1 text-sm text-red-700 dark:text-red-300">
              {t('failed')}
            </p>
          ) : null}
          <section aria-label={t('team')} className="border-border mt-1 border-t pt-1">
            <h2 className="text-muted-foreground px-3 py-1 text-xs font-medium uppercase">
              {t('team')}
            </h2>
            {presence.isError ? (
              <p className="text-muted-foreground px-3 py-1 text-sm">{t('teamError')}</p>
            ) : (
              <ul className="flex max-h-60 flex-col overflow-y-auto">
                {items.map((item) => {
                  const own = item.membershipId === membershipId;
                  const status = own ? ownStatus : item.status;
                  return (
                    <li key={item.membershipId} className="flex min-h-9 items-center gap-2 px-3">
                      <PresenceDot status={status} />
                      <span title={item.displayName} className="min-w-0 flex-1 truncate text-sm">
                        {item.displayName}
                        {own ? ` ${t('you')}` : ''}
                      </span>
                      <span className="text-muted-foreground text-xs">{t(`status.${status}`)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
