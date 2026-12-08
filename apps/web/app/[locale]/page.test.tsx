import { render, screen } from '@testing-library/react';
import { createTranslator, NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import HomePage from './page';

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async (namespace: string) =>
    createTranslator({ locale: 'en', messages: en, namespace } as never),
  ),
}));

describe('HomePage', () => {
  it('renders the product name as the main heading', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        {await HomePage({ params: Promise.resolve({ locale: 'en' }) })}
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Relaybird' })).toBeInTheDocument();
  });

  it('RF-UI-05 renders the theme switcher', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        {await HomePage({ params: Promise.resolve({ locale: 'en' }) })}
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument();
  });
});
