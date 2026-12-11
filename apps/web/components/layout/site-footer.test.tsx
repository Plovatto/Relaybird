import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { footerGroups } from '@/lib/site-links';
import { SiteFooter } from './site-footer';

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

describe('SiteFooter', () => {
  it('PRIV-06 the footer links privacy and terms in the locale', () => {
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <SiteFooter />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/en/privacy');
    expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/en/terms');
    expect(screen.getByRole('link', { name: 'Demo' })).toHaveAttribute('href', '/en/demo');
    expect(screen.getByRole('link', { name: 'Pricing' })).toHaveAttribute('href', '/en/pricing');
  });

  it('RF-UI-05 the footer opens the API docs and both repositories safely', () => {
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <SiteFooter />
      </NextIntlClientProvider>,
    );

    const external = [
      ['API docs', 'https://relaybird-api.plovatto.dev/docs'],
      ['Web repository on GitHub', 'https://github.com/Plovatto/Relaybird'],
      ['API repository on GitHub', 'https://github.com/Plovatto/API-Relaybird'],
    ] as const;
    for (const [name, href] of external) {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('href', href);
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    expect(screen.getByText('© Relaybird')).toBeInTheDocument();
  });

  it('RNF-08 every footer link has a label in pt', () => {
    render(
      <NextIntlClientProvider locale="pt" messages={pt}>
        <SiteFooter />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('link', { name: 'Privacidade' })).toBeInTheDocument();
    expect(footerGroups.flatMap((group) => group.links)).toHaveLength(7);
    expect(screen.getAllByRole('link')).toHaveLength(7);
  });
});
