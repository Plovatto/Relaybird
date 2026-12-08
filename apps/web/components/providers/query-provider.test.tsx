import { useQueryClient } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { QueryProvider } from './query-provider';

function Probe() {
  const client = useQueryClient();
  return <p>{String(client.getDefaultOptions().queries?.staleTime)}</p>;
}

describe('QueryProvider', () => {
  it('provides a query client to its children', () => {
    render(
      <QueryProvider>
        <Probe />
      </QueryProvider>,
    );

    expect(screen.getByText('30000')).toBeInTheDocument();
  });
});
