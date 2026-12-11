import { screen } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import { apiData } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { UsageSummary } from './usage-summary';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;

const usage = {
  documents: { used: 3, limit: 10 },
  storageBytes: { used: 5 * 1024 * 1024, limit: 20 * 1024 * 1024 },
  chunks: { used: 1200, limit: 5000 },
};

function sizeClasses(region: HTMLElement) {
  const card = region.firstElementChild as HTMLElement;
  return {
    card: card.className,
    meters: Array.from(card.children).map((meter) => ({
      meter: meter.className,
      bar: (meter.lastElementChild as HTMLElement).className,
    })),
  };
}

describe('UsageSummary', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
  });

  it('RF-UI-02 renders a skeleton of the same size classes while loading and after loading', async () => {
    let release: () => void = () => undefined;
    const usageReady = new Promise<void>((resolve) => {
      release = resolve;
    });
    get.mockImplementation(async (path: string) => {
      if (path === '/api/me') {
        return apiData(buildMe([buildMembership('owner')]));
      }
      await usageReady;
      return apiData(usage);
    });
    renderInSession(<UsageSummary orgId="org-1" />);

    const loading = sizeClasses(
      await screen.findByRole('region', { name: 'Knowledge base usage' }),
    );

    expect(loading.meters).toHaveLength(3);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

    release();
    await screen.findByText('3 of 10');

    const loaded = sizeClasses(screen.getByRole('region', { name: 'Knowledge base usage' }));

    expect(loaded.card).toBe(loading.card);
    expect(loaded.meters.map((item) => item.bar)).toEqual(loading.meters.map((item) => item.bar));
    expect(loaded.meters.map((item) => item.meter)).toEqual(
      loading.meters.map((item) => item.meter),
    );
  });
});
