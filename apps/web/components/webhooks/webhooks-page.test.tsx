import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import type { WebhookEndpoint } from '@/lib/api/webhooks';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { WebhooksPage } from './webhooks-page';

vi.mock('@/i18n/navigation', async () => {
  const { navigationMock } = await import('@/test-utils/navigation-mock');
  return navigationMock;
});

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), POST: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;

const SECRET = 'whsec_0123456789abcdef';

const endpoint: WebhookEndpoint = {
  id: 'hook-1',
  url: 'https://example.com/hooks/relaybird',
  description: 'CRM sync',
  events: ['conversation.created', 'document.ready'],
  isActive: true,
  disabledReason: null,
  failingSince: null,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  lastDelivery: { status: 'succeeded', at: '2026-12-02T09:30:00.000Z' },
};

function mockApi(endpoints: WebhookEndpoint[], plan: 'free' | 'pro' = 'pro') {
  const membership = buildMembership('owner');
  get.mockImplementation(async (path: string) =>
    path === '/api/me'
      ? apiData(buildMe([{ ...membership, organization: { ...membership.organization, plan } }]))
      : apiData({ items: endpoints }),
  );
}

async function openDialog() {
  fireEvent.click(await screen.findByRole('button', { name: 'Add endpoint' }));
  return screen.getByRole('dialog', { name: 'Add webhook endpoint' });
}

function fillAndSubmit(dialog: HTMLElement, url: string, eventLabel = 'Conversation created') {
  fireEvent.change(within(dialog).getByLabelText('Endpoint URL'), { target: { value: url } });
  fireEvent.click(within(dialog).getByRole('checkbox', { name: eventLabel }));
  fireEvent.click(within(dialog).getByRole('button', { name: 'Add endpoint' }));
}

describe('WebhooksPage', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    post.mockReset();
  });

  it('RF-HOOK-01 creating an endpoint shows the secret once with copy, and closing the dialog removes it from the page', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    mockApi([]);
    post.mockResolvedValue(apiData({ endpoint, secret: SECRET }, 201));
    renderInSession(<WebhooksPage />);

    const dialog = await openDialog();
    fillAndSubmit(dialog, 'https://example.com/hooks/relaybird');

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/api/orgs/{orgId}/webhooks', {
        params: { path: { orgId: 'org-1' } },
        body: { url: 'https://example.com/hooks/relaybird', events: ['conversation.created'] },
      }),
    );
    const reveal = await screen.findByRole('dialog', { name: 'Endpoint created' });
    expect(within(reveal).getByLabelText('Signing secret')).toHaveValue(SECRET);
    expect(within(reveal).getByText(/You will not see this secret again/)).toBeInTheDocument();
    expect(within(reveal).getByText(/Relaybird-Signature/)).toBeInTheDocument();

    fireEvent.click(within(reveal).getByRole('button', { name: 'Copy secret' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(SECRET));
    expect(await within(reveal).findByText('Secret copied')).toBeInTheDocument();

    fireEvent.click(within(reveal).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.queryByDisplayValue(SECRET)).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(SECRET);
  });

  it('RF-HOOK-01 sends the trimmed description when it is filled', async () => {
    mockApi([]);
    post.mockResolvedValue(apiData({ endpoint, secret: SECRET }, 201));
    renderInSession(<WebhooksPage />);

    const dialog = await openDialog();
    fireEvent.change(within(dialog).getByLabelText('Description (optional)'), {
      target: { value: '  CRM sync  ' },
    });
    fillAndSubmit(dialog, 'https://example.com/hooks/relaybird');

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/api/orgs/{orgId}/webhooks', {
        params: { path: { orgId: 'org-1' } },
        body: {
          url: 'https://example.com/hooks/relaybird',
          description: 'CRM sync',
          events: ['conversation.created'],
        },
      }),
    );
  });

  it('RF-HOOK-07 URL_BLOCKED shows the translated reason on the url field', async () => {
    mockApi([]);
    post.mockResolvedValue(apiFailure(400, 'URL_BLOCKED', { reason: 'private_address' }));
    renderInSession(<WebhooksPage />);

    const dialog = await openDialog();
    fillAndSubmit(dialog, 'https://intranet.example.com/hook');

    const field = await within(dialog).findByLabelText('Endpoint URL');
    await waitFor(() => expect(field).toHaveAttribute('aria-invalid', 'true'));
    expect(
      within(dialog).getByText(
        'This address points to a private or internal network. Use a public address.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Add webhook endpoint' })).toBeInTheDocument();
  });

  it('RF-HOOK-07 an unknown URL_BLOCKED reason falls back to the invalid address text', async () => {
    mockApi([]);
    post.mockResolvedValue(apiFailure(400, 'URL_BLOCKED', { reason: 'something_new' }));
    renderInSession(<WebhooksPage />);

    const dialog = await openDialog();
    fillAndSubmit(dialog, 'https://example.com/hook');

    expect(await within(dialog).findByText(/Enter a full URL without a fragment/)).toBeVisible();
  });

  it('RF-HOOK-01 at least one event is required', async () => {
    mockApi([]);
    renderInSession(<WebhooksPage />);

    const dialog = await openDialog();
    fireEvent.change(within(dialog).getByLabelText('Endpoint URL'), {
      target: { value: 'https://example.com/hook' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add endpoint' }));

    expect(await within(dialog).findByText('Choose at least one event.')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-HOOK-01 select all and the group toggles change the chosen events', async () => {
    mockApi([]);
    renderInSession(<WebhooksPage />);

    const dialog = await openDialog();
    const selectAll = within(dialog).getByRole('checkbox', { name: 'Select all events' });
    const conversations = within(dialog).getByRole('checkbox', {
      name: 'Select all Conversations events',
    });
    const documents = within(dialog).getByRole('checkbox', {
      name: 'Select all Documents events',
    });
    const eventBoxes = () =>
      within(dialog)
        .getAllByRole('checkbox')
        .filter((box) => box !== selectAll && box !== conversations && box !== documents);

    fireEvent.click(selectAll);
    expect(eventBoxes().every((box) => (box as HTMLInputElement).checked)).toBe(true);
    expect(conversations).toBeChecked();
    expect(documents).toBeChecked();

    fireEvent.click(conversations);
    expect(conversations).not.toBeChecked();
    expect(selectAll).not.toBeChecked();
    expect(within(dialog).getByRole('checkbox', { name: 'Conversation closed' })).not.toBeChecked();
    expect(within(dialog).getByRole('checkbox', { name: 'Document ready' })).toBeChecked();

    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'Conversation closed' }));
    expect(conversations).not.toBeChecked();

    fireEvent.click(selectAll);
    expect(selectAll).toBeChecked();
    fireEvent.click(selectAll);
    expect(eventBoxes().some((box) => (box as HTMLInputElement).checked)).toBe(false);
  });

  it('RN-07 at the plan limit the create button is replaced by the upgrade link', async () => {
    mockApi([endpoint], 'free');
    renderInSession(<WebhooksPage />);

    const link = await screen.findByRole('link', { name: 'Upgrade to Pro' });
    expect(link).toHaveAttribute('href', '/en/app/settings/billing');
    expect(screen.queryByRole('button', { name: 'Add endpoint' })).not.toBeInTheDocument();
    expect(screen.getByText('1 of 1 endpoints used')).toBeInTheDocument();
  });

  it('RN-07 on Pro at the limit there is no upgrade link', async () => {
    const full = Array.from({ length: 5 }, (_, index) => ({ ...endpoint, id: `hook-${index}` }));
    mockApi(full, 'pro');
    renderInSession(<WebhooksPage />);

    expect(await screen.findByText('Endpoint limit reached')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Upgrade to Pro' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add endpoint' })).not.toBeInTheDocument();
  });

  it('RF-UI-03 shows the endpoint url as text with its events and last delivery', async () => {
    const hostile = { ...endpoint, url: 'https://example.com/<img src=x onerror=alert(1)>' };
    mockApi([hostile]);
    renderInSession(<WebhooksPage />);

    expect(await screen.findByText(hostile.url)).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
    expect(screen.queryByRole('link', { name: hostile.url })).not.toBeInTheDocument();
    expect(screen.getByText('Conversation created')).toBeInTheDocument();
    expect(screen.getByText('Document ready')).toBeInTheDocument();
    expect(screen.getByText('Delivered')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('RF-UI-03 shows an empty state when there are no endpoints', async () => {
    mockApi([]);
    renderInSession(<WebhooksPage />);

    expect(await screen.findByText('No webhook endpoints yet')).toBeInTheDocument();
    expect(screen.getByText('0 of 5 endpoints used')).toBeInTheDocument();
  });

  it('RF-UI-03 shows a loading state while the endpoints load', async () => {
    get.mockImplementation(async (path: string) =>
      path === '/api/me'
        ? apiData(buildMe([buildMembership('owner')]))
        : new Promise(() => undefined),
    );
    renderInSession(<WebhooksPage />);

    expect(await screen.findByRole('heading', { name: 'Webhooks' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('button', { name: 'Add endpoint' })).not.toBeInTheDocument();
  });

  it('RF-UI-03 shows an error state and retries when the endpoints fail to load', async () => {
    let attempts = 0;
    get.mockImplementation(async (path: string) => {
      if (path === '/api/me') {
        return apiData(buildMe([buildMembership('owner')]));
      }
      attempts += 1;
      return attempts === 1 ? apiFailure(500, 'INTERNAL_ERROR') : apiData({ items: [endpoint] });
    });
    renderInSession(<WebhooksPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('https://example.com/hooks/relaybird')).toBeInTheDocument();
  });

  it('RF-UI-04 members without webhooks:write see the no access state', async () => {
    get.mockImplementation(async (path: string) =>
      path === '/api/me'
        ? apiData(buildMe([buildMembership('agent')]))
        : apiData({ items: [endpoint] }),
    );
    renderInSession(<WebhooksPage />);

    expect(await screen.findByText('You do not have access to this page')).toBeInTheDocument();
    expect(get).not.toHaveBeenCalledWith('/api/orgs/{orgId}/webhooks', expect.anything());
  });
});
