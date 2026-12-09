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

  it('SEG-03 shows the retry time in minutes for a locked account', () => {
    renderMessage(
      new ApiError({ status: 429, code: 'ACCOUNT_LOCKED', details: { retryAfterSeconds: 840 } }),
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Try again in 14 minutes');
  });

  it('SEG-03 rounds the retry time up and uses the singular for one minute', () => {
    renderMessage(
      new ApiError({ status: 429, code: 'ACCOUNT_LOCKED', details: { retryAfterSeconds: 20 } }),
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Try again in 1 minute.');
  });

  it('SEG-03 shows the retry time for a rate limited request in pt', () => {
    renderMessage(
      new ApiError({ status: 429, code: 'RATE_LIMITED', details: { retryAfterSeconds: 120 } }),
      'pt',
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Tente de novo em 2 minutos');
  });

  it('RN-06 shows the used and limit values for a plan limit', () => {
    renderMessage(
      new ApiError({ status: 422, code: 'PLAN_LIMIT_REACHED', details: { limit: 10, used: 10 } }),
    );

    expect(screen.getByRole('alert')).toHaveTextContent('10 of 10 seats');
  });

  it('RN-07 shows the used and limit values for the documents resource', () => {
    renderMessage(
      new ApiError({
        status: 422,
        code: 'PLAN_LIMIT_REACHED',
        details: { resource: 'documents', limit: 10, used: 10 },
      }),
    );

    expect(screen.getByRole('alert')).toHaveTextContent('10 of 10 documents');
  });

  it('RN-07 shows the used and limit values for the FAQ pairs resource in pt', () => {
    renderMessage(
      new ApiError({
        status: 422,
        code: 'PLAN_LIMIT_REACHED',
        details: { resource: 'faqEntries', limit: 1000, used: 1000 },
      }),
      'pt',
    );

    expect(screen.getByRole('alert')).toHaveTextContent('1000 de 1000 perguntas frequentes');
  });

  it('RN-07 falls back to the generic message for a resource without its own text', () => {
    renderMessage(
      new ApiError({
        status: 422,
        code: 'PLAN_LIMIT_REACHED',
        details: { resource: 'storageBytes', limit: 100, used: 100 },
      }),
    );

    expect(screen.getByRole('alert')).toHaveTextContent(en.Errors.PLAN_LIMIT_REACHED);
  });

  it('RN-06 falls back to the generic plan limit message without the values', () => {
    renderMessage(new ApiError({ status: 422, code: 'PLAN_LIMIT_REACHED' }));

    expect(screen.getByRole('alert')).toHaveTextContent(en.Errors.PLAN_LIMIT_REACHED);
  });

  it('falls back to the generic locked message without a retry time', () => {
    renderMessage(new ApiError({ status: 429, code: 'ACCOUNT_LOCKED' }));

    expect(screen.getByRole('alert')).toHaveTextContent(en.Errors.ACCOUNT_LOCKED);
  });
});
