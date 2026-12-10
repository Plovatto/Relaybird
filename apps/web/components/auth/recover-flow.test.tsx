import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { apiClient } from '@/lib/api/client';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { RecoverFlow } from './recover-flow';

const push = vi.fn();

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return { ...navigationMock, useRouter: () => ({ push }) };
});

vi.mock('@/lib/api/client', () => ({ apiClient: { POST: vi.fn(), PATCH: vi.fn() } }));

const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;
const patch = vi.mocked(apiClient.PATCH) as unknown as ReturnType<typeof vi.fn>;

function recoverResponse(remainingCodes: number, locale: 'en' | 'pt' = 'en') {
  return {
    data: {
      user: { id: 'u1', name: 'Ana', email: 'ana@example.com', locale, theme: 'system' },
      remainingCodes,
    },
    response: new Response(null, { status: 200 }),
  };
}

function failure(status: number, code: string, details: Record<string, unknown> = {}) {
  return { error: { code, details }, response: new Response(null, { status }) };
}

function renderFlow(next?: string, locale: 'en' | 'pt' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : pt}>
      <RecoverFlow next={next} />
    </NextIntlClientProvider>,
  );
}

function fillAndSubmit(code = 'abcde-23456', newPassword = 'a-brand-new-password') {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: ' ana@example.com ' } });
  fireEvent.change(screen.getByLabelText('Recovery code'), { target: { value: code } });
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: newPassword } });
  fireEvent.click(screen.getByRole('button', { name: 'Recover access' }));
}

describe('RecoverFlow', () => {
  beforeEach(() => {
    post.mockReset();
    push.mockReset();
    patch.mockReset();
    patch.mockResolvedValue({ data: {}, response: new Response(null, { status: 200 }) });
  });

  it('requires every field', async () => {
    renderFlow();

    fireEvent.click(screen.getByRole('button', { name: 'Recover access' }));

    expect(await screen.findAllByText('This field is required.')).toHaveLength(3);
    expect(post).not.toHaveBeenCalled();
  });

  it('validates the new password length before submitting', async () => {
    renderFlow();

    fillAndSubmit('abcde-23456', 'short');

    expect(await screen.findByText('Use at least 10 characters.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-AUTH-07 recovery code input accepts lowercase and a hyphen as typed', async () => {
    post.mockResolvedValue(recoverResponse(7));
    renderFlow();

    fillAndSubmit('abcde-23456');

    await waitFor(() => expect(post).toHaveBeenCalled());
    expect(screen.queryByText('This field is required.')).not.toBeInTheDocument();
    expect(post).toHaveBeenCalledWith('/api/auth/recover', {
      body: {
        email: 'ana@example.com',
        code: 'abcde-23456',
        newPassword: 'a-brand-new-password',
      },
    });
  });

  it('RF-AUTH-07 shows the remaining codes and continues to the app in the page locale and saves it (#96)', async () => {
    post.mockResolvedValue(recoverResponse(7, 'pt'));
    renderFlow();

    fillAndSubmit();

    expect(await screen.findByRole('heading', { name: 'Access recovered' })).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('You have 7 recovery codes left.');
    expect(screen.queryByRole('link', { name: 'Generate new codes' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/app'));
    expect(patch).toHaveBeenCalledWith('/api/me', { body: { locale: 'en' } });
  });

  it('RF-AUTH-07 continues to the safe next path', async () => {
    post.mockResolvedValue(recoverResponse(7));
    renderFlow('/app/account');

    fillAndSubmit();
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }));

    await waitFor(() => expect(push).toHaveBeenCalledWith('/app/account'));
    expect(patch).not.toHaveBeenCalled();
  });

  it('RF-AUTH-07 does not warn while 3 codes remain', async () => {
    post.mockResolvedValue(recoverResponse(3));
    renderFlow();
    fillAndSubmit();
    await screen.findByRole('heading', { name: 'Access recovered' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('RF-AUTH-07 warns with a link to generate new codes when 2 remain', async () => {
    post.mockResolvedValue(recoverResponse(2));
    renderFlow();

    fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You are running out of recovery codes.',
    );
    expect(screen.getByRole('link', { name: 'Generate new codes' })).toHaveAttribute(
      'href',
      '/en/app/account',
    );
  });

  it('RF-AUTH-07 warns when no codes remain', async () => {
    post.mockResolvedValue(recoverResponse(0));
    renderFlow();

    fillAndSubmit();

    expect(await screen.findByRole('status')).toHaveTextContent('You have no recovery codes left.');
    expect(screen.getByRole('link', { name: 'Generate new codes' })).toBeInTheDocument();
  });

  it('RF-AUTH-07 shows INVALID_RECOVERY_CODE and stays on the form', async () => {
    post.mockResolvedValue(failure(401, 'INVALID_RECOVERY_CODE'));
    renderFlow();

    fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent('This recovery code is invalid.');
    expect(screen.getByLabelText('Recovery code')).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it('SEG-03 shows the retry time in minutes for ACCOUNT_LOCKED', async () => {
    post.mockResolvedValue(failure(429, 'ACCOUNT_LOCKED', { retryAfterSeconds: 900 }));
    renderFlow();

    fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent('Try again in 15 minutes');
  });

  it('RF-AUTH-07 shows PASSWORD_TOO_COMMON', async () => {
    post.mockResolvedValue(failure(400, 'PASSWORD_TOO_COMMON'));
    renderFlow();

    fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This password is too common. Choose a stronger one.',
    );
  });

  it('links back to sign in preserving next', () => {
    renderFlow('/app/account');

    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute(
      'href',
      '/en/login?next=%2Fapp%2Faccount',
    );
  });

  it('renders in Portuguese', () => {
    renderFlow(undefined, 'pt');

    expect(screen.getByRole('heading', { name: 'Recupere seu acesso' })).toBeInTheDocument();
    expect(screen.getByLabelText('Código de recuperação')).toBeInTheDocument();
  });
});
