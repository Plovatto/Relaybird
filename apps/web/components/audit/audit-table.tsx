'use client';

import { useFormatter, useTranslations } from 'next-intl';
import type { AuditEvent } from '@/lib/api/audit';
import { cn } from '@/lib/cn';
import { AUDIT_EVENT_LABEL_KEYS } from './audit-event-types';

type AuditTableProps = Readonly<{
  events: readonly AuditEvent[];
  timeZone: string;
}>;

const cellClassName = 'px-3 py-2 align-top';

export function AuditTable({ events, timeZone }: AuditTableProps) {
  const t = useTranslations('AuditLog');
  const format = useFormatter();

  return (
    <div
      role="region"
      aria-label={t('tableLabel')}
      tabIndex={0}
      className="border-border focus-visible:ring-ring overflow-x-auto rounded-xl border focus-visible:ring-2 focus-visible:outline-none"
    >
      <table className="w-full min-w-xl text-left text-sm">
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th scope="col" className={cellClassName}>
              {t('columns.type')}
            </th>
            <th scope="col" className={cellClassName}>
              {t('columns.actor')}
            </th>
            <th scope="col" className={cellClassName}>
              {t('columns.ip')}
            </th>
            <th scope="col" className={cellClassName}>
              {t('columns.date')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-border divide-y">
          {events.map((event) => (
            <tr key={event.id}>
              <td className={cellClassName}>{t(`types.${AUDIT_EVENT_LABEL_KEYS[event.type]}`)}</td>
              <td
                title={event.actor?.name}
                className={cn(cellClassName, 'max-w-32 truncate')}
              >
                {event.actor?.name ?? t('unknownActor')}
              </td>
              <td className={cn(cellClassName, 'min-w-32 break-all')}>{event.ip ?? t('noIp')}</td>
              <td className={cn(cellClassName, 'whitespace-nowrap')}>
                <time dateTime={event.createdAt}>
                  {format.dateTime(new Date(event.createdAt), {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                    timeZone,
                  })}
                </time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
