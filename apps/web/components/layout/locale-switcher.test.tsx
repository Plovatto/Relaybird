import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { setMockPathname } from '@/test-utils/navigation-mock';
import { LocaleSwitcher } from './locale-switcher';

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

describe('LocaleSwitcher', () => {
  beforeEach(() => {
    setMockPathname('/app/inbox');
  });

  it('RF-UI-01 locale switcher points to the same path in the other locale', () => {
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <LocaleSwitcher />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('link', { name: 'Português' })).toHaveAttribute(
      'href',
      '/pt/app/inbox',
    );
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/en/app/inbox');
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('link', { name: 'Português' })).not.toHaveAttribute('aria-current');
  });

  it('RF-UI-01 locale switcher marks the current locale in pt', () => {
    render(
      <NextIntlClientProvider locale="pt" messages={pt}>
        <LocaleSwitcher />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('navigation', { name: 'Idioma' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Português' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/en/app/inbox');
  });
});
