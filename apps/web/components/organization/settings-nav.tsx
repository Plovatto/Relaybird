'use client';

import { useTranslations } from 'next-intl';
import {
  membershipCan,
  type PermissionKey,
  useCurrentOrg,
} from '@/components/session/session-context';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

type SettingsNavItem = Readonly<{
  key: 'organization' | 'assistant' | 'widget' | 'team' | 'webhooks';
  href: string;
  permission: PermissionKey;
}>;

const settingsNavItems: readonly SettingsNavItem[] = [
  { key: 'organization', href: '/app/settings/organization', permission: 'org:read' },
  { key: 'assistant', href: '/app/settings/assistant', permission: 'assistant:read' },
  { key: 'widget', href: '/app/settings/widget', permission: 'widget:write' },
  { key: 'team', href: '/app/settings/team', permission: 'members:read' },
  { key: 'webhooks', href: '/app/settings/webhooks', permission: 'webhooks:write' },
];

export function SettingsNav() {
  const t = useTranslations('SettingsNav');
  const pathname = usePathname();
  const currentOrg = useCurrentOrg();
  const items = settingsNavItems.filter((item) => membershipCan(currentOrg, item.permission));

  if (items.length === 0) {
    return null;
  }

  return (
    <nav aria-label={t('label')} className="mb-6">
      <ul className="border-border flex gap-1 overflow-x-auto overscroll-x-contain border-b">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <li key={item.key} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'focus-visible:ring-ring inline-flex min-h-11 items-center border-b-2 px-3 text-sm font-medium whitespace-nowrap focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none',
                  active
                    ? 'border-primary text-foreground'
                    : 'text-muted-foreground hover:text-foreground border-transparent',
                )}
              >
                {t(item.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
