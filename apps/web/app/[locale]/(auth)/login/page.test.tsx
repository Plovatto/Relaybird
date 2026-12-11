import { render, screen } from '@testing-library/react';
import { createTranslator } from 'next-intl';
import en from '@/messages/en.json';
import LoginPage from './page';

const DEMO_KEY = 'pk_live_demowidgetkey0000000';

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async ({ namespace }: { namespace: string }) =>
    createTranslator({ locale: 'en', messages: en, namespace } as never),
  ),
}));

vi.mock('@/components/auth/login-form', () => ({
  LoginForm: ({ next, demo }: { next?: string; demo?: boolean }) => (
    <form data-testid="login-form" data-next={next} data-demo={String(demo)} />
  ),
}));

vi.mock('@/lib/security/get-nonce', () => ({
  getNonce: vi.fn(async () => 'nonce-value'),
}));

async function renderLoginPage(next?: string) {
  render(
    await LoginPage({
      params: Promise.resolve({ locale: 'en' }),
      searchParams: Promise.resolve(next === undefined ? {} : { next }),
    }),
  );
}

describe('LoginPage', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    document.querySelectorAll('script[data-key]').forEach((script) => script.remove());
  });

  it('renders the title and the login form with the safe next path', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_PUBLIC_KEY', '');

    await renderLoginPage('/app');

    expect(screen.getByRole('heading', { level: 1, name: en.Auth.loginTitle })).toBeInTheDocument();
    expect(screen.getByTestId('login-form')).toHaveAttribute('data-next', '/app');
  });

  it('loads the demo widget with the demo key and the request nonce', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_PUBLIC_KEY', DEMO_KEY);

    await renderLoginPage();

    const script = document.querySelector('script[data-key]');
    expect(script).toHaveAttribute('src', '/widget.js');
    expect(script).toHaveAttribute('data-key', DEMO_KEY);
    expect(script).toHaveAttribute('nonce', 'nonce-value');
  });

  it('RF-UI-06 shows the demo button when the demo key is configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_PUBLIC_KEY', DEMO_KEY);

    await renderLoginPage();

    expect(screen.getByTestId('login-form')).toHaveAttribute('data-demo', 'true');
  });

  it('RF-UI-06 the button is absent without the demo key', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_PUBLIC_KEY', '');

    await renderLoginPage();

    expect(screen.getByTestId('login-form')).toHaveAttribute('data-demo', 'false');
  });

  it('renders no widget script when the demo key is not configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_PUBLIC_KEY', '');

    await renderLoginPage();

    expect(document.querySelector('script[data-key]')).toBeNull();
  });
});
