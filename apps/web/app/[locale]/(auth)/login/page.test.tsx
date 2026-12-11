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
  LoginForm: ({ next }: { next?: string }) => <form data-testid="login-form" data-next={next} />,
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
  });

  it('renders the title and the login form with the safe next path', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_PUBLIC_KEY', '');

    await renderLoginPage('/app');

    expect(screen.getByRole('heading', { level: 1, name: en.Auth.loginTitle })).toBeInTheDocument();
    expect(screen.getByTestId('login-form')).toHaveAttribute('data-next', '/app');
  });

  it('RF-UI-06 does not load the demo widget even with the demo key', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_PUBLIC_KEY', DEMO_KEY);

    await renderLoginPage();

    expect(document.querySelector('script[data-key]')).toBeNull();
  });
});
