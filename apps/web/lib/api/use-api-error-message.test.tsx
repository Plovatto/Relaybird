import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { ApiError } from './api-error';
import { NETWORK_ERROR_CODE } from './error-codes';
import { useApiErrorMessage } from './use-api-error-message';

function ErrorMessage({ error }: Readonly<{ error: unknown }>) {
  const getMessage = useApiErrorMessage();
  return <p role="alert">{getMessage(error)}</p>;
}

function renderMessage(error: unknown, locale: 'en' | 'pt' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : pt}>
      <ErrorMessage error={error} />
    </NextIntlClientProvider>,
  );
}

describe('useApiErrorMessage', () => {
  it('RF-UI-04 shows the translated message for a known error code', () => {
    renderMessage(new ApiError({ status: 404, code: 'NOT_FOUND', message: 'Technical text' }));

    expect(screen.getByRole('alert')).toHaveTextContent(en.Errors.NOT_FOUND);
    expect(screen.getByRole('alert')).not.toHaveTextContent('Technical text');
  });

  it('RF-UI-04 shows the message in the active locale', () => {
    renderMessage(new ApiError({ status: 403, code: 'FORBIDDEN' }), 'pt');

    expect(screen.getByRole('alert')).toHaveTextContent(pt.Errors.FORBIDDEN);
  });

  it('RF-UI-04 falls back to a generic message for an unknown code', () => {
    renderMessage(new ApiError({ status: 418, code: 'SOMETHING_NEW', message: 'Technical text' }));

    expect(screen.getByRole('alert')).toHaveTextContent(en.Errors.UNKNOWN_ERROR);
    expect(screen.getByRole('alert')).not.toHaveTextContent('Technical text');
  });

  it('falls back to a generic message for a value that is not an ApiError', () => {
    renderMessage(new Error('boom'));

    expect(screen.getByRole('alert')).toHaveTextContent(en.Errors.UNKNOWN_ERROR);
  });

  it('shows the network message for a network failure', () => {
    renderMessage(new ApiError({ status: 0, code: NETWORK_ERROR_CODE }));

    expect(screen.getByRole('alert')).toHaveTextContent(en.Errors.NETWORK_ERROR);
  });
});
