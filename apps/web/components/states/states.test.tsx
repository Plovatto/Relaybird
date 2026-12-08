import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import en from '@/messages/en.json';
import { EmptyState } from './empty-state';
import { ErrorState } from './error-state';
import { Skeleton } from './skeleton';

function renderWithIntl(ui: ReactNode) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe('state components', () => {
  it('RF-UI-03 skeleton, empty and error states render', () => {
    renderWithIntl(
      <>
        <Skeleton lines={2} />
        <EmptyState
          title="No documents yet"
          description="Upload a document to get started."
          action={<button type="button">Upload</button>}
        />
        <ErrorState onRetry={vi.fn()} />
      </>,
    );

    const loading = screen.getByRole('status');
    expect(loading).toHaveAttribute('aria-busy', 'true');
    expect(loading).toHaveTextContent('Loading');
    expect(screen.getByText('No documents yet')).toBeInTheDocument();
    expect(screen.getByText('Upload a document to get started.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Upload' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.');
  });

  it('RF-UI-03 error state retry calls onRetry', () => {
    const onRetry = vi.fn();
    renderWithIntl(<ErrorState message="Could not load conversations." onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load conversations.');

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('RF-UI-03 empty state omits description and action when not given', () => {
    renderWithIntl(<EmptyState title="Nothing here" />);

    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
