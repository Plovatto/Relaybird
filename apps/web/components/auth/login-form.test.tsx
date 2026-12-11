import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { apiClient } from '@/lib/api/client';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { LoginForm } from './login-form';

const push = vi.fn();

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return { ...navigationMock, useRouter: () => ({ push }) };
});

vi.mock('@/lib/api/client', () => ({ apiClient: { POST: vi.fn(), PATCH: vi.fn() } }));

const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;
const patch = vi.mocked(apiClient.PATCH) as unknown as ReturnType<typeof vi.fn>;

function loginResponse(locale: 'en' | 'pt' = 'en') {
  return {
    data: { user: { id: 'u1', name: 'Ana', email: 'ana@example.com', locale, theme: 'system' } },
    response: new Response(null, { status: 200 }),
  };
}

function failure(status: number, code: string, details: Record<string, unknown> = {}) {
  return { error: { code, details }, response: new Response(null, { status }) };
}

function renderForm(next?: string, locale: 'en' | 'pt' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : pt}>
      <LoginForm next={next} />
    </NextIntlClientProvider>,
  );
}

function fillAndSubmit(email = 'ana@example.com', password = 'whatever-password') {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('LoginForm', () => {
  beforeEach(() => {
    post.mockReset();
    push.mockReset();
    patch.mockReset();
    patch.mockResolvedValue({ data: {}, response: new Response(null, { status: 200 }) });
  });

  it('requires both fields', async () => {
    renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findAllByText('This field is required.')).toHaveLength(2);
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-AUTH-03 posts trimmed credentials and goes to the app in the page locale', async () => {
    post.mockResolvedValue(loginResponse('en'));
    renderForm();

    fillAndSubmit(' ana@example.com ');

    await waitFor(() => expect(push).toHaveBeenCalledWith('/app'));
    expect(patch).not.toHaveBeenCalled();
    expect(post).toHaveBeenCalledWith('/api/auth/login', {
      body: { email: 'ana@example.com', password: 'whatever-password' },
    });
  });

  it('RF-AUTH-03 returns to the safe next path after logging in', async () => {
    post.mockResolvedValue(loginResponse());
    renderForm('/invite/abc');

    fillAndSubmit();

    await waitFor(() => expect(push).toHaveBeenCalledWith('/invite/abc'));
  });

  it('RF-AUTH-03 keeps the sign-in page locale and saves it as the profile locale (#96)', async () => {
    post.mockResolvedValue(loginResponse('en'));
    renderForm(undefined, 'pt');

    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'ana@example.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'whatever-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/app'));
    expect(patch).toHaveBeenCalledWith('/api/me', { body: { locale: 'pt' } });
  });

  it('RF-AUTH-03 still signs in when saving the profile locale fails (#96)', async () => {
    post.mockResolvedValue(loginResponse('pt'));
    patch.mockRejectedValue(new Error('network'));
    renderForm();

    fillAndSubmit();

    await waitFor(() => expect(push).toHaveBeenCalledWith('/app'));
    expect(patch).toHaveBeenCalledWith('/api/me', { body: { locale: 'en' } });
  });

  it('RF-AUTH-03 shows the same generic message for INVALID_CREDENTIALS', async () => {
    post.mockResolvedValue(failure(401, 'INVALID_CREDENTIALS'));
    renderForm();

    fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.');
    expect(push).not.toHaveBeenCalled();
  });

  it('SEG-03 shows the retry time in minutes for ACCOUNT_LOCKED', async () => {
    post.mockResolvedValue(failure(429, 'ACCOUNT_LOCKED', { retryAfterSeconds: 900 }));
    renderForm();

    fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent('Try again in 15 minutes');
  });

  it('SEG-03 shows the retry time for RATE_LIMITED', async () => {
    post.mockResolvedValue(failure(429, 'RATE_LIMITED', { retryAfterSeconds: 61 }));
    renderForm();

    fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent('Try again in 2 minutes');
  });

  it('links to recovery and sign-up preserving next', () => {
    renderForm('/invite/abc');

    expect(screen.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute(
      'href',
      '/en/recover?next=%2Finvite%2Fabc',
    );
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute(
      'href',
      '/en/signup?next=%2Finvite%2Fabc',
    );
  });

  it('links to recovery and sign-up without next when there is none', () => {
    renderForm();

    expect(screen.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute(
      'href',
      '/en/recover',
    );
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute(
      'href',
      '/en/signup',
    );
  });

  it('renders in pt', () => {
    renderForm(undefined, 'pt');

    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Esqueceu a senha?' })).toBeInTheDocument();
  });

  it('links to the live demo page', () => {
    renderForm();

    expect(screen.getByRole('link', { name: 'Try the live demo' })).toHaveAttribute(
      'href',
      '/en/demo',
    );
  });
});
