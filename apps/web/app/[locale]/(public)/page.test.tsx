import { redirect } from '@/i18n/navigation';
import LocaleRootPage from './page';

vi.mock('@/i18n/navigation', () => ({ redirect: vi.fn() }));

describe('LocaleRootPage', () => {
  it.each(['en', 'pt'])('redirects the %s root to the panel of that locale', async (locale) => {
    await LocaleRootPage({ params: Promise.resolve({ locale }) });

    expect(redirect).toHaveBeenCalledWith({ href: '/app', locale });
  });
});
