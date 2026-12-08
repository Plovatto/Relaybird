import type { IconType } from 'react-icons';
import {
  LuBookOpen,
  LuCircleUser,
  LuFlaskConical,
  LuInbox,
  LuLayoutDashboard,
  LuSettings,
} from 'react-icons/lu';
import type { PermissionKey } from '@/components/session/session-context';

export type NavItem = Readonly<{
  key: 'inbox' | 'knowledge' | 'playground' | 'dashboard' | 'settings' | 'account';
  href: string;
  matchPrefix: string;
  icon: IconType;
  permission?: PermissionKey;
}>;

export const navItems: readonly NavItem[] = [
  {
    key: 'inbox',
    href: '/app/inbox',
    matchPrefix: '/app/inbox',
    icon: LuInbox,
    permission: 'conversations:read',
  },
  {
    key: 'knowledge',
    href: '/app/knowledge',
    matchPrefix: '/app/knowledge',
    icon: LuBookOpen,
    permission: 'documents:read',
  },
  {
    key: 'playground',
    href: '/app/playground',
    matchPrefix: '/app/playground',
    icon: LuFlaskConical,
    permission: 'assistant:test',
  },
  {
    key: 'dashboard',
    href: '/app/dashboard',
    matchPrefix: '/app/dashboard',
    icon: LuLayoutDashboard,
    permission: 'analytics:read',
  },
  {
    key: 'settings',
    href: '/app/settings/organization',
    matchPrefix: '/app/settings',
    icon: LuSettings,
    permission: 'org:read',
  },
  { key: 'account', href: '/app/account', matchPrefix: '/app/account', icon: LuCircleUser },
];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  return pathname === item.matchPrefix || pathname.startsWith(`${item.matchPrefix}/`);
}
