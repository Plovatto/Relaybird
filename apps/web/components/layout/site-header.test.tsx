import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { ThemeProvider } from '@/components/theme/theme-provider';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { setMockPathname } from '@/test-utils/navigation-mock';
import { SiteHeader } from './site-header';

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

function renderHeader(locale: 'en' | 'pt' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : pt}>
      <ThemeProvider>
        <SiteHeader />
      </ThemeProvider>
    </NextIntlClientProvider>,
  );
}

describe('SiteHeader', () => {
  beforeEach(() => {
    setMockPathname('/pricing');
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  it('RF-UI-05 header links point to the locale routes and mark the current page', () => {
    renderHeader();

    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Demo' })).toHaveAttribute('href', '/en/demo');
    expect(within(nav).getByRole('link', { name: 'Pricing' })).toHaveAttribute(
      'href',
      '/en/pricing',
    );
    expect(within(nav).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/en/login');
    expect(within(nav).getByRole('link', { name: 'Start free' })).toHaveAttribute(
      'href',
      '/en/signup',
    );
    expect(within(nav).getByRole('link', { name: 'Pricing' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Demo' })).not.toHaveAttribute('aria-current');
  });

  it('RNF-08 header labels are translated to pt', () => {
    renderHeader('pt');

    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(within(nav).getByRole('link', { name: 'Preços' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Começar grátis' })).toBeInTheDocument();
  });

  it('RNF-07 the mobile menu opens with aria-expanded, closes on Escape and returns focus', async () => {
    const user = userEvent.setup();
    renderHeader();

    const button = screen.getByRole('button', { name: 'Menu' });
    const menuId = button.getAttribute('aria-controls');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById(menuId ?? '')).not.toBeVisible();

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(menuId ?? '')).toBeVisible();

    const mobileLink = within(document.getElementById(menuId ?? '') as HTMLElement).getByRole(
      'link',
      { name: 'Demo' },
    );
    mobileLink.focus();
    await user.keyboard('{Escape}');

    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
  });

  it('RF-UI-05 the brand link keeps its accessible name and hides the mark', () => {
    const { container } = renderHeader();

    expect(screen.getByRole('link', { name: 'Relaybird' })).toHaveAttribute('href', '/en');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
