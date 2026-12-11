import { fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { QueryProvider } from '@/components/providers/query-provider';
import { SessionProvider } from '@/components/session/session-context';
import { CURRENT_ORG_STORAGE_KEY } from '@/components/session/use-stored-org-id';
import { apiClient } from '@/lib/api/client';
import type { MeResponse } from '@/lib/api/use-me';
import { RealtimeContext } from '@/lib/realtime/realtime-context';
import en from '@/messages/en.json';
import { createNoopRealtimeValue } from '@/test-utils/fake-realtime';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { setMockPathname } from '@/test-utils/navigation-mock';
import { AppShell } from './app-shell';
import { SIDEBAR_STORAGE_KEY } from './use-sidebar-collapsed';

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn(), POST: vi.fn() } }));

function shell(me: MeResponse = buildMe()) {
  return (
    <NextIntlClientProvider locale="en" messages={en}>
      <QueryProvider>
        <SessionProvider me={me}>
          <RealtimeContext.Provider value={createNoopRealtimeValue()}>
            <AppShell>
              <p>Page content</p>
            </AppShell>
          </RealtimeContext.Provider>
        </SessionProvider>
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

  it('RF-UI-01 open drawer is a modal dialog that keeps Tab focus inside', () => {
    const clientRects = vi
      .spyOn(HTMLElement.prototype, 'getClientRects')
      .mockReturnValue([new DOMRect(0, 0, 10, 10)] as unknown as DOMRectList);
    render(shell());
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));

    const dialog = screen.getByRole('dialog', { name: 'Main navigation' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    const first = within(dialog).getAllByRole('link')[0];
    const last = within(dialog).getByRole('button', { name: 'Collapse sidebar' });

    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(first).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();

    clientRects.mockRestore();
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
    expect(screen.getByRole('link', { name: 'Knowledge base' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(screen.getByRole('link', { name: 'Account' })).not.toHaveAttribute('aria-current');
  });

  it('RF-UI-01 shell shows the presence control with the own status', () => {
    render(shell());

    expect(screen.getByRole('button', { name: /Online/ })).toBeInTheDocument();
  });

  it('RF-UI-02 settings nav is shown to an owner and an admin', () => {
    const { unmount } = render(shell(buildMe([buildMembership('owner')])));
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/en/app/settings/organization',
    );
    unmount();

    render(shell(buildMe([buildMembership('admin')])));
    expect(screen.getByRole('link', { name: 'Settings' })).toBeInTheDocument();
  });

  it('RF-UI-02 settings nav is hidden for an agent', () => {
    render(shell(buildMe([buildMembership('agent')])));

    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Knowledge base' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Account' })).toBeInTheDocument();
  });

  it('RF-ORG-10 a user without an organization sees the empty state instead of the page', () => {
    render(shell(buildMe([])));

    expect(screen.getByText('You do not belong to any organization')).toBeInTheDocument();
    expect(screen.queryByText('Page content')).not.toBeInTheDocument();
  });

  it('RF-AUTH-10 a user without an organization can still open the account page', () => {
    setMockPathname('/app/account');
    render(shell(buildMe([])));

    expect(screen.getByText('Page content')).toBeInTheDocument();
    expect(screen.queryByText('You do not belong to any organization')).not.toBeInTheDocument();
  });

  it('RF-ORG-02 nav follows the permissions of the current organization after switching', () => {
    localStorage.setItem(CURRENT_ORG_STORAGE_KEY, 'org-1');
    render(
      shell(
        buildMe([
          buildMembership('owner', 'org-1', 'Acme'),
          buildMembership('agent', 'org-2', 'Beta'),
        ]),
      ),
    );
    expect(screen.getByRole('link', { name: 'Settings' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Organization: Acme' }));
    fireEvent.click(screen.getByRole('option', { name: /Beta/ }));

    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Organization: Beta' })).toBeInTheDocument();
  });

  it('RN-25 the demo banner shows in the demo organization only', () => {
    const demo = buildMe([buildMembership('agent', 'org-demo', 'Fernwood', true)], true);
    const { unmount } = render(shell(demo));

    expect(screen.getByRole('note')).toHaveTextContent(en.Demo.banner);
    unmount();

    render(shell());

    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });
});
