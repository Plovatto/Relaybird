import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { ThemeProvider } from '@/components/theme/theme-provider';
import en from '@/messages/en.json';
import { setMockPathname } from '@/test-utils/navigation-mock';
import PublicLayout from './layout';

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

function renderLayout() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <ThemeProvider>
        <PublicLayout>
          <p>Page content</p>
        </PublicLayout>
      </ThemeProvider>
    </NextIntlClientProvider>,
  );
}

describe('PublicLayout', () => {
  beforeEach(() => {
    setMockPathname('/');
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

  it('RF-UI-05 renders header, main and footer landmarks with the theme switcher', () => {
    renderLayout();

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent('Page content');
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Relaybird' })).toHaveAttribute('href', '/en');
  });
});
