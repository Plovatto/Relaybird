import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { ThemeProvider } from '@/components/theme/theme-provider';
import en from '@/messages/en.json';
import { setMockPathname } from '@/test-utils/navigation-mock';
import AuthLayout from './layout';

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

function renderLayout() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <ThemeProvider>
        <AuthLayout>
          <p>Page content</p>
        </AuthLayout>
      </ThemeProvider>
    </NextIntlClientProvider>,
  );
}

describe('AuthLayout', () => {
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

  it('RF-UI-05 renders the header with switchers and the page inside the main landmark', () => {
    renderLayout();

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Relaybird' })).toHaveAttribute('href', '/en');
    expect(screen.getByRole('main')).toHaveTextContent('Page content');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
  });
});
