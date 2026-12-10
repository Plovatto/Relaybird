import { render, screen } from '@testing-library/react';
import { createTranslator, NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import AppHomePage from './page';

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async (namespace: string) =>
    createTranslator({ locale: 'en', messages: en, namespace } as never),
  ),
}));

describe('AppHomePage', () => {
  it('RF-UI-03 renders a page heading and a translated empty state', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        {await AppHomePage({ params: Promise.resolve({ locale: 'en' }) })}
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: en.AppHome.title })).toBeInTheDocument();
    expect(screen.getByText(en.AppHome.emptyTitle)).toBeInTheDocument();
    expect(screen.getByText(en.AppHome.emptyDescription)).toBeInTheDocument();
  });
});
