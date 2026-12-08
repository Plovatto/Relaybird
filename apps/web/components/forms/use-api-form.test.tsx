import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { z } from 'zod';
import { ApiError } from '@/lib/api/api-error';
import { TextField } from './text-field';
import { getFieldErrors, useApiForm } from './use-api-form';

const schema = z.object({ email: z.string().min(1), name: z.string().min(1) });

function TestForm({ onSubmit }: Readonly<{ onSubmit: () => Promise<unknown> }>) {
  const { form, submit, submitError } = useApiForm(schema, {
    defaultValues: { email: 'ana@example.com', name: 'Ana' },
  });

  return (
    <form onSubmit={submit(onSubmit)} noValidate>
      <TextField
        label="Email"
        {...form.register('email')}
        error={form.formState.errors.email?.message}
      />
      <TextField
        label="Name"
        {...form.register('name')}
        error={form.formState.errors.name?.message}
      />
      {submitError ? <p role="alert">Form failed</p> : null}
      <button type="submit">Send</button>
    </form>
  );
}

describe('useApiForm', () => {
  it('puts API field errors on the right fields', async () => {
    const error = new ApiError({
      status: 400,
      code: 'VALIDATION_FAILED',
      details: { fields: { email: ['Invalid email'], name: ['Too short'] } },
    });
    render(<TestForm onSubmit={() => Promise.reject(error)} />);

    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid'));
    expect(screen.getByText('Invalid email')).toBeInTheDocument();
    expect(screen.getByText('Too short')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('exposes other errors as the submit error', async () => {
    render(
      <TestForm
        onSubmit={() => Promise.reject(new ApiError({ status: 401, code: 'INVALID_CREDENTIALS' }))}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Form failed');
  });

  it('blocks submission when the schema fails', async () => {
    const onSubmit = vi.fn(() => Promise.resolve());
    render(<TestForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid'));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('getFieldErrors', () => {
  it('returns nothing for other codes or malformed details', () => {
    expect(getFieldErrors(new ApiError({ status: 400, code: 'NOT_FOUND' }))).toEqual([]);
    expect(
      getFieldErrors(
        new ApiError({ status: 400, code: 'VALIDATION_FAILED', details: { fields: 'x' } }),
      ),
    ).toEqual([]);
    expect(getFieldErrors(new Error('boom'))).toEqual([]);
  });

  it('takes the first message of each field', () => {
    const error = new ApiError({
      status: 400,
      code: 'VALIDATION_FAILED',
      details: { fields: { password: ['Too short', 'Too common'] } },
    });

    expect(getFieldErrors(error)).toEqual([['password', 'Too short']]);
  });
});
