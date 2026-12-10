import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import LocaleNotFound from './not-found';

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

describe('LocaleNotFound', () => {
  it.each([
    ['en', en.NotFound],
    ['pt', pt.NotFound],
  ] as const)('RF-UI-03 renders a translated not-found page in %s', (locale, messages) => {
    render(
      <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : pt}>
        <LocaleNotFound />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: messages.title })).toBeInTheDocument();
    expect(screen.getByText(messages.description)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: messages.back })).toHaveAttribute('href', '/en/app');
  });
});
