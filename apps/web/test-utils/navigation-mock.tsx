import type { AnchorHTMLAttributes } from 'react';

const state = { pathname: '/' };

export function setMockPathname(pathname: string) {
  state.pathname = pathname;
}

type MockLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  locale?: string;
};

function Link({ href, locale = 'en', ...rest }: MockLinkProps) {
  return <a href={`/${locale}${href === '/' ? '' : href}`} {...rest} />;
}

export const navigationMock = {
  Link,
  usePathname: () => state.pathname,
  useRouter: () => ({ push: () => undefined, replace: () => undefined }),
};
