import { fireEvent, screen } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import { apiData } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { KnowledgePage } from './knowledge-page';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn() },
}));

const navigation = vi.hoisted(() => ({
  tab: null as string | null,
  question: null as string | null,
  replace: vi.fn(),
}));

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return {
    ...navigationMock,
    usePathname: () => '/app/knowledge',
    useRouter: () => ({ push: vi.fn(), replace: navigation.replace }),
  };
});

vi.mock('next/navigation', () => ({
  useSearchParams: () =>
    new URLSearchParams({
      ...(navigation.tab ? { tab: navigation.tab } : {}),
      ...(navigation.question === null ? {} : { question: navigation.question }),
    }),
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;

const usage = {
  documents: { used: 3, limit: 10 },
  storageBytes: { used: 5 * 1024 * 1024, limit: 20 * 1024 * 1024 },
  chunks: { used: 1200, limit: 5000 },
};

function mockApi(role: 'owner' | 'agent') {
  get.mockImplementation(async (path: string) => {
    if (path === '/api/me') {
      return apiData(buildMe([buildMembership(role)]));
    }
    if (path === '/api/orgs/{orgId}/documents/usage') {
      return apiData(usage);
    }
    return apiData({ items: [], nextCursor: null });
  });
}

describe('KnowledgePage', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    navigation.tab = null;
    navigation.question = null;
    navigation.replace.mockReset();
  });

  it('RF-DOC-13 shows the usage bars with used and limit values', async () => {
    mockApi('owner');
    renderInSession(<KnowledgePage />);

    await screen.findByText('3 of 10');
    const region = screen.getByRole('region', { name: 'Knowledge base usage' });

    expect(region).toHaveTextContent('3 of 10');
    expect(region).toHaveTextContent('5 MB of 20 MB');
    expect(region).toHaveTextContent('1,200 of 5,000');
    expect(screen.getByLabelText('Storage', { selector: 'progress' })).toHaveAttribute(
      'value',
      String(5 * 1024 * 1024),
    );
  });

  it('RF-UI-02 opens on the documents tab and the agent sees the explanation', async () => {
    mockApi('agent');
    renderInSession(<KnowledgePage />);

    expect(await screen.findByRole('tab', { name: 'Documents' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(
      await screen.findByText('Documents added by owners and admins will appear here.'),
    ).toBeInTheDocument();
  });

  it('RF-UI-03 the FAQ tab is chosen by the query string and shows its list', async () => {
    mockApi('owner');
    navigation.tab = 'faq';
    renderInSession(<KnowledgePage />);

    expect(await screen.findByRole('tab', { name: 'FAQ' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(await screen.findByText('No FAQ pairs yet')).toBeInTheDocument();
    expect(screen.getByRole('tabpanel')).toBeInTheDocument();
  });

  it('RF-DOC-04 the question in the query string opens the FAQ form pre-filled', async () => {
    mockApi('owner');
    navigation.tab = 'faq';
    navigation.question = 'Do you ship abroad?';
    renderInSession(<KnowledgePage />);

    expect(await screen.findByLabelText('Question', { selector: 'input' })).toHaveValue(
      'Do you ship abroad?',
    );
  });

  it('RF-UI-03 clicking a tab and pressing the arrow keys update the tab in the URL', async () => {
    mockApi('owner');
    renderInSession(<KnowledgePage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'FAQ' }));
    expect(navigation.replace).toHaveBeenLastCalledWith('/app/knowledge?tab=faq');

    navigation.replace.mockClear();
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Documents' }), { key: 'ArrowRight' });
    expect(navigation.replace).toHaveBeenLastCalledWith('/app/knowledge?tab=faq');

    navigation.replace.mockClear();
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Documents' }), { key: 'ArrowLeft' });
    expect(navigation.replace).toHaveBeenLastCalledWith('/app/knowledge?tab=faq');
  });

  it('RF-UI-02 owners see the upload controls on the documents tab', async () => {
    mockApi('owner');
    renderInSession(<KnowledgePage />);

    expect(await screen.findByRole('group', { name: 'Add documents' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose files' })).toBeInTheDocument();
  });
});
