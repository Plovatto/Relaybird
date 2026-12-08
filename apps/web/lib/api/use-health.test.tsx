import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useHealth } from './use-health';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('./client', () => ({ apiClient: { GET: get } }));

function wrapper({ children }: Readonly<{ children: ReactNode }>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useHealth', () => {
  it('returns the typed health response from GET /health', async () => {
    get.mockResolvedValue({
      data: { status: 'ok', checks: { database: 'up' } },
      response: new Response(),
    });

    const { result } = renderHook(() => useHealth(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith('/health');
    expect(result.current.data).toEqual({ status: 'ok', checks: { database: 'up' } });
  });

  it('returns the degraded body when the api answers 503', async () => {
    get.mockResolvedValue({
      error: { status: 'degraded', checks: { database: 'down' } },
      response: new Response(null, { status: 503 }),
    });

    const { result } = renderHook(() => useHealth(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.status).toBe('degraded');
  });

  it('RF-UI-04 fails with an ApiError carrying the error code', async () => {
    get.mockResolvedValue({
      error: { code: 'MAINTENANCE', message: 'Technical text', details: {} },
      response: new Response(null, { status: 502 }),
    });

    const { result } = renderHook(() => useHealth(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ name: 'ApiError', code: 'MAINTENANCE' });
  });
});
