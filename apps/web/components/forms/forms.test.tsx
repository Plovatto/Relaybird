import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { ApiError } from '@/lib/api/api-error';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { FormError } from './form-error';
import { PasswordField } from './password-field';
import { SubmitButton } from './submit-button';
import { TextField } from './text-field';

function renderWithIntl(ui: ReactNode, locale: 'en' | 'pt' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : pt}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe('TextField', () => {
  it('shows its label tied to the input', () => {
    renderWithIntl(<TextField label="Email" />);

    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid');
  });

  it('links the error text with aria-describedby and marks the input invalid', () => {
    renderWithIntl(<TextField label="Email" hint="Work address" error="Enter a valid email." />);

    const input = screen.getByLabelText('Email');
    const describedBy = input.getAttribute('aria-describedby') ?? '';

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(describedBy.split(' ')).toHaveLength(2);
    expect(describedBy).toContain(screen.getByText('Enter a valid email.').id);
    expect(describedBy).toContain(screen.getByText('Work address').id);
  });
});

describe('PasswordField', () => {
  it('toggles the input type and keeps focus on the toggle', () => {
    renderWithIntl(<PasswordField label="Password" />);

    const input = screen.getByLabelText('Password');
    const toggle = screen.getByRole('button', { name: 'Show password' });
    toggle.focus();
    fireEvent.click(toggle);

    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toBe(toggle);
    expect(toggle).toHaveFocus();

    fireEvent.click(toggle);

    expect(input).toHaveAttribute('type', 'password');
  });

  it('names the toggle in the active locale', () => {
    renderWithIntl(<PasswordField label="Senha" />, 'pt');

    expect(screen.getByRole('button', { name: 'Mostrar senha' })).toBeInTheDocument();
  });
});

describe('FormError', () => {
  it('RF-UI-04 FormError shows the translated message for a known code and the fallback for an unknown one', () => {
    const { rerender } = renderWithIntl(
      <FormError error={new ApiError({ status: 401, code: 'INVALID_CREDENTIALS' })} />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(en.Errors.INVALID_CREDENTIALS);

    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <FormError error={new ApiError({ status: 418, code: 'SOMETHING_NEW' })} />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(en.Errors.UNKNOWN_ERROR);
  });

  it('renders nothing without an error', () => {
    renderWithIntl(<FormError error={null} />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('SubmitButton', () => {
  it('is disabled and busy while pending', () => {
    renderWithIntl(<SubmitButton pending>Sign in</SubmitButton>);

    const button = screen.getByRole('button', { name: 'Sign in' });

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('is enabled when idle', () => {
    renderWithIntl(<SubmitButton>Sign in</SubmitButton>);

    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });
});
