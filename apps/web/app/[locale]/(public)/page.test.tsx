import { render, screen } from '@testing-library/react';
import { createTranslator, NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import HomePage from './page';

const messagesByLocale = { en, pt };
const current = vi.hoisted(() => ({ locale: 'en' }));

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async (namespace: string) =>
    createTranslator({
      locale: current.locale,
      messages: messagesByLocale[current.locale as keyof typeof messagesByLocale],
      namespace,
    } as never),
  ),
}));

describe('HomePage', () => {
  it.each([
    ['en', en.HomePage.tagline],
    ['pt', pt.HomePage.tagline],
  ] as const)(
    'renders the hero with the product name and tagline in %s',
    async (locale, tagline) => {
      current.locale = locale;
      render(
        <NextIntlClientProvider locale={locale} messages={messagesByLocale[locale]}>
          {await HomePage({ params: Promise.resolve({ locale }) })}
        </NextIntlClientProvider>,
      );

      expect(screen.getByRole('heading', { level: 1, name: 'Relaybird' })).toBeInTheDocument();
      expect(screen.getByText(tagline)).toBeInTheDocument();
    },
  );
});
