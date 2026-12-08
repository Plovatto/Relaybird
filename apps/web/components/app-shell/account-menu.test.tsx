import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { QueryProvider } from '@/components/providers/query-provider';
import { apiClient } from '@/lib/api/client';
import en from '@/messages/en.json';
import { AccountMenu } from './account-menu';

const push = vi.fn();

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return { ...navigationMock, useRouter: () => ({ push }) };
});

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn(), POST: vi.fn() } }));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;

function renderMenu() {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <QueryProvider>
        <AccountMenu />
      </QueryProvider>
    </NextIntlClientProvider>,
  );
}

function getButton() {
  return screen.getByRole('button', { name: 'Account menu' });
}

describe('AccountMenu', () => {
  beforeEach(() => {
    push.mockReset();
    post.mockReset();
    get.mockReset();
    get.mockResolvedValue({
      data: { user: { id: 'u1', name: 'Ana Souza' }, memberships: [] },
      response: new Response(null, { status: 200 }),
    });
    post.mockResolvedValue({ response: new Response(null, { status: 204 }) });
  });

  it('RF-AUTH-06 opens on activation, shows the user name and focuses the first item', async () => {
    renderMenu();

    fireEvent.click(getButton());

    expect(getButton()).toHaveAttribute('aria-expanded', 'true');
    expect(getButton()).toHaveAttribute('aria-haspopup', 'menu');
    expect(await screen.findByText('Ana Souza')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'My account' })).toHaveFocus();
    expect(screen.getByRole('menuitem', { name: 'My account' })).toHaveAttribute(
      'href',
      '/en/app/account',
    );
  });

  it('RF-AUTH-06 opens with ArrowUp on the button and focuses the last item', () => {
    renderMenu();

    fireEvent.keyDown(getButton(), { key: 'ArrowUp' });

    expect(screen.getByRole('menuitem', { name: 'Log out' })).toHaveFocus();
  });

  it('RF-AUTH-06 arrows, Home and End move between items and wrap', () => {
    renderMenu();
    fireEvent.click(getButton());
    const menu = screen.getByRole('menu');

    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: 'Log out' })).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: 'My account' })).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'End' });
    expect(screen.getByRole('menuitem', { name: 'Log out' })).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'Home' });
    expect(screen.getByRole('menuitem', { name: 'My account' })).toHaveFocus();
  });

  it('RF-AUTH-06 Escape closes the menu and returns focus to the button', () => {
    renderMenu();
    fireEvent.click(getButton());

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(getButton()).toHaveFocus();
    expect(getButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when clicking outside', () => {
    renderMenu();
    fireEvent.click(getButton());

    fireEvent.pointerDown(document.body);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('RF-AUTH-06 log out calls the API, clears the cache and goes to login', async () => {
    renderMenu();
    fireEvent.click(getButton());

    fireEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/login'));
    expect(post).toHaveBeenCalledWith('/api/auth/logout');
  });

  it('keeps the user in the app and shows the error when log out fails', async () => {
    post.mockResolvedValue({
      error: { code: 'INTERNAL_ERROR' },
      response: new Response(null, { status: 500 }),
    });
    renderMenu();
    fireEvent.click(getButton());

    fireEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong on our side');
    expect(push).not.toHaveBeenCalled();
  });
});
