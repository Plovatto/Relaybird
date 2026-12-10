import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { ApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { SignupFlow } from './signup-flow';

const push = vi.fn();

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return { ...navigationMock, useRouter: () => ({ push }) };
});

vi.mock('@/lib/api/client', () => ({ apiClient: { POST: vi.fn(), PATCH: vi.fn() } }));

const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;
const patch = vi.mocked(apiClient.PATCH) as unknown as ReturnType<typeof vi.fn>;

const codes = [
  'ABCDE-23456',
  'FGHJK-78923',
  'MNPQR-23456',
  'STUVW-23456',
  'XYZAB-23456',
  'CDEFG-78923',
  'HJKMN-23456',
  'PQRST-78923',
];

function signupResponse() {
  return {
    data: { user: {}, organization: {}, recoveryCodes: codes },
    response: new Response(null, { status: 201 }),
  };
}

function failure(status: number, code: string) {
  return { error: { code }, response: new Response(null, { status }) };
}

function renderFlow(inviteNext?: string, locale: 'en' | 'pt' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : pt}>
      <SignupFlow inviteNext={inviteNext} />
    </NextIntlClientProvider>,
  );
}

function fillForm(overrides: { password?: string } = {}) {
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ana Souza' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: overrides.password ?? 'a-long-password-1' },
  });
  const organization = screen.queryByLabelText('Organization name');
  if (organization) {
    fireEvent.change(organization, { target: { value: 'Acme' } });
  }
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
}

describe('SignupFlow', () => {
  beforeEach(() => {
    post.mockReset();
    push.mockReset();
    patch.mockReset();
    patch.mockResolvedValue({ data: {}, response: new Response(null, { status: 200 }) });
  });

  it('validates lengths before submitting', async () => {
    renderFlow();
    fillForm({ password: 'short' });
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'A' } });

    submit();

    expect(await screen.findByText('Use at least 10 characters.')).toBeInTheDocument();
    expect(screen.getByText('Use at least 2 characters.')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true');
    expect(post).not.toHaveBeenCalled();
  });

  it('requires the fields', async () => {
    renderFlow();

    submit();

    expect(await screen.findAllByText('This field is required.')).toHaveLength(4);
    expect(post).not.toHaveBeenCalled();
  });

  it('shows EMAIL_TAKEN by code', async () => {
    post.mockResolvedValue(failure(409, 'EMAIL_TAKEN'));
    renderFlow();
    fillForm();

    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent('This email is already in use.');
  });

  it('shows PASSWORD_TOO_COMMON by code', async () => {
    post.mockResolvedValue(failure(400, 'PASSWORD_TOO_COMMON'));
    renderFlow();
    fillForm();

    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent('This password is too common');
  });

  it('sends the organization name and trimmed values', async () => {
    post.mockResolvedValue(signupResponse());
    renderFlow();
    fillForm();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: ' ana@example.com ' } });

    submit();

    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(post).toHaveBeenCalledWith('/api/auth/signup', {
      body: {
        name: 'Ana Souza',
        email: 'ana@example.com',
        password: 'a-long-password-1',
        organizationName: 'Acme',
      },
    });
  });

  it('RF-AUTH-02 shows the 8 codes once and continue stays disabled until saved is checked', async () => {
    post.mockResolvedValue(signupResponse());
    renderFlow();
    fillForm();

    submit();

    const heading = await screen.findByRole('heading', { name: 'Save your recovery codes' });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(codes);
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument();
    const next = screen.getByRole('button', { name: 'Continue' });
    expect(next).toBeDisabled();

    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved my codes' }));

    expect(next).toBeEnabled();
    fireEvent.click(next);
    await waitFor(() => expect(push).toHaveBeenCalledWith('/app'));
    expect(patch).toHaveBeenCalledWith('/api/me', { body: { locale: 'en' } });
  });

  it('hides the organization field and continues to the invite when next is an invite', async () => {
    post.mockResolvedValue(signupResponse());
    renderFlow('/invite/abc123');
    expect(screen.queryByLabelText('Organization name')).not.toBeInTheDocument();
    fillForm();

    submit();

    await screen.findByRole('heading', { name: 'Save your recovery codes' });
    expect(post).toHaveBeenCalledWith('/api/auth/signup', {
      body: { name: 'Ana Souza', email: 'ana@example.com', password: 'a-long-password-1' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved my codes' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/invite/abc123'));
  });

  it('links to the login page', () => {
    renderFlow();

    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/en/login');
  });

  it('renders in Portuguese', () => {
    renderFlow(undefined, 'pt');

    expect(screen.getByRole('heading', { name: 'Crie sua conta' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome da organização')).toBeInTheDocument();
  });

  it('keeps the form after a network failure', async () => {
    post.mockRejectedValue(new ApiError({ status: 0, code: 'NETWORK_ERROR' }));
    renderFlow();
    fillForm();

    submit();

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });
});
