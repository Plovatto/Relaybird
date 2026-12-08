import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/api-error';
import en from '@/messages/en.json';
import { ConfirmDialog } from './confirm-dialog';

const onClose = vi.fn();

function renderDialog(onConfirm: () => Promise<unknown>) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <QueryClientProvider client={new QueryClient()}>
        <ConfirmDialog
          title="Remove member"
          description="Ana will lose access."
          confirmLabel="Remove"
          destructive
          onConfirm={onConfirm}
          onClose={onClose}
        />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('ConfirmDialog', () => {
  beforeEach(() => onClose.mockReset());

  it('RF-UI-03 is labelled by its title and focuses the safe action first', () => {
    renderDialog(() => Promise.resolve());

    expect(screen.getByRole('dialog', { name: 'Remove member' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('RF-UI-03 Escape cancels without confirming', () => {
    const onConfirm = vi.fn(() => Promise.resolve());
    renderDialog(onConfirm);

    fireEvent(
      screen.getByRole('dialog', { name: 'Remove member' }),
      new Event('cancel', { cancelable: true }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('RF-UI-03 confirming runs the action and closes', async () => {
    const onConfirm = vi.fn(() => Promise.resolve());
    renderDialog(onConfirm);

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('RF-UI-03 shows the API error by code and stays open', async () => {
    renderDialog(() => Promise.reject(new ApiError({ status: 403, code: 'OWNER_REQUIRED' })));

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Only the organization owner can do this.',
    );
    expect(onClose).not.toHaveBeenCalled();
  });
});
