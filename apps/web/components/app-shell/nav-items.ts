import type { IconType } from 'react-icons';
import {
  LuBookOpen,
  LuCircleUser,
  LuFlaskConical,
  LuInbox,
  LuLayoutDashboard,
  LuSettings,
} from 'react-icons/lu';

export type NavItem = Readonly<{
  key: 'inbox' | 'knowledge' | 'playground' | 'dashboard' | 'settings' | 'account';
  href: string;
  matchPrefix: string;
  icon: IconType;
}>;

export const navItems: readonly NavItem[] = [
  { key: 'inbox', href: '/app/inbox', matchPrefix: '/app/inbox', icon: LuInbox },
  { key: 'knowledge', href: '/app/knowledge', matchPrefix: '/app/knowledge', icon: LuBookOpen },
  {
    key: 'playground',
    href: '/app/playground',
    matchPrefix: '/app/playground',
    icon: LuFlaskConical,
  },
  {
    key: 'dashboard',
    href: '/app/dashboard',
    matchPrefix: '/app/dashboard',
    icon: LuLayoutDashboard,
  },
  {
    key: 'settings',
    href: '/app/settings/assistant',
    matchPrefix: '/app/settings',
    icon: LuSettings,
  },
  { key: 'account', href: '/app/account', matchPrefix: '/app/account', icon: LuCircleUser },
];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  return pathname === item.matchPrefix || pathname.startsWith(`${item.matchPrefix}/`);
}
