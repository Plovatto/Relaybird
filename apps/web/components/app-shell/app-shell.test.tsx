import { fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { QueryProvider } from '@/components/providers/query-provider';
import { apiClient } from '@/lib/api/client';
import en from '@/messages/en.json';
import { setMockPathname } from '@/test-utils/navigation-mock';
import { AppShell } from './app-shell';
import { SIDEBAR_STORAGE_KEY } from './use-sidebar-collapsed';

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn(), POST: vi.fn() } }));

function shell() {
  return (
    <NextIntlClientProvider locale="en" messages={en}>
      <QueryProvider>
        <AppShell>
          <p>Page content</p>
        </AppShell>
      </QueryProvider>
    </NextIntlClientProvider>
  );
}

function getSidebar() {
  const sidebar = document.getElementById('app-sidebar');
  if (!sidebar) {
    throw new Error('sidebar not found');
  }
  return sidebar;
}

describe('AppShell', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(apiClient.GET).mockResolvedValue({
      error: { code: 'UNAUTHENTICATED' },
      response: new Response(null, { status: 401 }),
    } as never);
    setMockPathname('/app');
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

  it('RF-UI-01 renders header, navigation and main landmarks', () => {
    render(shell());

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent('Page content');
  });

  it('RF-UI-01 sidebar collapses and is keyboard operable', () => {
    render(shell());
    const toggle = within(getSidebar()).getByRole('button', { name: 'Collapse sidebar' });

    expect(toggle.tagName).toBe('BUTTON');
    toggle.focus();
    expect(toggle).toHaveFocus();
    expect(getSidebar()).toHaveAttribute('data-collapsed', 'false');

    fireEvent.click(toggle);

    expect(getSidebar()).toHaveAttribute('data-collapsed', 'true');
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe('true');
    expect(within(getSidebar()).getByRole('button', { name: 'Expand sidebar' })).toHaveFocus();
  });

  it('RF-UI-01 sidebar collapsed state is restored from storage', () => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, 'true');

    render(shell());

    expect(getSidebar()).toHaveAttribute('data-collapsed', 'true');
  });

  it('RF-UI-01 drawer opens, moves focus in and closes with Escape returning focus', () => {
    render(shell());
    const menuButton = screen.getByRole('button', { name: 'Open menu' });

    expect(menuButton).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(menuButton);

    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    expect(getSidebar()).toHaveAttribute('data-open', 'true');
    expect(within(getSidebar()).getByRole('button', { name: 'Close menu' })).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(getSidebar()).toHaveAttribute('data-open', 'false');
    expect(menuButton).toHaveFocus();
  });

  it('RF-UI-01 drawer closes when the overlay is clicked', () => {
    const { container } = render(shell());
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));

    const overlay = container.querySelector('[aria-hidden="true"].fixed');
    expect(overlay).not.toBeNull();
    fireEvent.click(overlay as Element);

    expect(getSidebar()).toHaveAttribute('data-open', 'false');
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveFocus();
  });

  it('RF-UI-01 drawer closes on route change', () => {
    const { rerender } = render(shell());
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(getSidebar()).toHaveAttribute('data-open', 'true');

    setMockPathname('/app/inbox');
    rerender(shell());

    expect(getSidebar()).toHaveAttribute('data-open', 'false');
  });

  it('RF-UI-01 active nav item has aria-current', () => {
    setMockPathname('/app/settings/team');
    render(shell());

    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Inbox' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Account' })).not.toHaveAttribute('aria-current');
  });

  it('RF-UI-01 shell shows non-functional placeholders for organization and presence', () => {
    render(shell());

    expect(screen.getByRole('button', { name: 'Organization' })).toBeDisabled();
    expect(screen.getByText('Presence')).toBeInTheDocument();
  });
});
