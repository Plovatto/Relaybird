'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/dialog/confirm-dialog';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import {
  type SessionItem,
  useRevokeOtherSessions,
  useRevokeSession,
  useSessions,
} from '@/lib/api/sessions';
import { parseUserAgent } from '@/lib/user-agent';
import { AccountSection } from './account-section';

const secondaryButtonClassName =
  'border-border hover:bg-muted focus-visible:ring-ring inline-flex min-h-11 items-center justify-center rounded-md border px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none';

type Pending = Readonly<{ kind: 'one'; session: SessionItem }> | Readonly<{ kind: 'others' }>;

export function SessionsSection() {
  const t = useTranslations('Account.sessions');
  const format = useFormatter();
  const sessions = useSessions();
  const revokeOne = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();
  const [pending, setPending] = useState<Pending | null>(null);

  const label = (session: SessionItem) => {
    const { browser, system } = parseUserAgent(session.userAgent);
    if (browser && system) {
      return t('browserOnSystem', { browser, system });
    }
    return browser ?? system ?? t('unknownDevice');
  };

  const items = sessions.data?.items ?? [];
  const hasOthers = items.some((session) => !session.current);

  const renderBody = () => {
    if (sessions.isPending) {
      return <Skeleton lines={2} />;
    }
    if (sessions.isError) {
      return <ErrorState onRetry={() => void sessions.refetch()} />;
    }
    if (items.length === 0) {
      return <p className="text-muted-foreground text-sm">{t('empty')}</p>;
    }
    return (
      <ul className="divide-border border-border divide-y rounded-md border">
        {items.map((session) => (
          <li
            key={session.id}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex flex-col gap-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                <span>{label(session)}</span>
                {session.current ? (
                  <span className="bg-muted text-foreground rounded-full px-2 py-0.5 text-xs">
                    {t('thisDevice')}
                  </span>
                ) : null}
              </p>
              <p className="text-muted-foreground text-sm">
                {session.ip ? t('ip', { ip: session.ip }) : t('ipUnknown')}
                {' · '}
                {t('lastUsed', {
                  date: format.dateTime(new Date(session.lastUsedAt), {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }),
                })}
              </p>
            </div>
            {session.current ? null : (
              <button
                type="button"
                onClick={() => setPending({ kind: 'one', session })}
                aria-label={t('endNamed', { device: label(session) })}
                className={secondaryButtonClassName}
              >
                {t('end')}
              </button>
            )}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <AccountSection title={t('title')}>
      <p className="text-muted-foreground text-sm">{t('description')}</p>
      {renderBody()}
      {hasOthers ? (
        <button
          type="button"
          onClick={() => setPending({ kind: 'others' })}
          className={`${secondaryButtonClassName} sm:self-start`}
        >
          {t('endOthers')}
        </button>
      ) : null}
      {pending?.kind === 'one' ? (
        <ConfirmDialog
          title={t('confirmOneTitle')}
          description={t('confirmOneDescription', { device: label(pending.session) })}
          confirmLabel={t('end')}
          destructive
          onConfirm={() => revokeOne.mutateAsync(pending.session.id)}
          onClose={() => setPending(null)}
        />
      ) : null}
      {pending?.kind === 'others' ? (
        <ConfirmDialog
          title={t('confirmOthersTitle')}
          description={t('confirmOthersDescription')}
          confirmLabel={t('endOthers')}
          destructive
          onConfirm={() => revokeOthers.mutateAsync()}
          onClose={() => setPending(null)}
        />
      ) : null}
    </AccountSection>
  );
}
