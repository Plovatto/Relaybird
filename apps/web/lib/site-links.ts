export const API_DOCS_URL = 'https://relaybird-api.plovatto.dev/docs';
export const WEB_REPOSITORY_URL = 'https://github.com/Plovatto/Relaybird';
export const API_REPOSITORY_URL = 'https://github.com/Plovatto/API-Relaybird';

export type SiteLink = Readonly<{
  key: string;
  href: string;
  external?: true;
}>;

export type SiteLinkGroup = Readonly<{
  key: string;
  links: readonly SiteLink[];
}>;

export const demoLink: SiteLink = { key: 'demo', href: '/demo' };
export const pricingLink: SiteLink = { key: 'pricing', href: '/pricing' };

export const headerLinks: readonly SiteLink[] = [demoLink, pricingLink];
export const loginLink: SiteLink = { key: 'login', href: '/login' };
export const startFreeLink: SiteLink = { key: 'startFree', href: '/signup' };

export const footerGroups: readonly SiteLinkGroup[] = [
  { key: 'product', links: [demoLink, pricingLink] },
  {
    key: 'legal',
    links: [
      { key: 'privacy', href: '/privacy' },
      { key: 'terms', href: '/terms' },
    ],
  },
  {
    key: 'developers',
    links: [
      { key: 'apiDocs', href: API_DOCS_URL, external: true },
      { key: 'webRepository', href: WEB_REPOSITORY_URL, external: true },
      { key: 'apiRepository', href: API_REPOSITORY_URL, external: true },
    ],
  },
];
