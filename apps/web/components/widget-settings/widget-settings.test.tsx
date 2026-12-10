import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import type { WidgetSettings as WidgetSettingsData } from '@/lib/api/widget';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { WidgetSettings } from './widget-settings';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), PUT: vi.fn(), POST: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const put = vi.mocked(apiClient.PUT) as unknown as ReturnType<typeof vi.fn>;
const post = vi.mocked(apiClient.POST) as unknown as ReturnType<typeof vi.fn>;

const PUBLIC_KEY = 'pk_live_abcdefghijklmnopqrstuvwx';
const NEW_KEY = 'pk_live_zyxwvutsrqponmlkjihgfedc';
const WIDGET_PATH = '/api/orgs/{orgId}/widget';
const ASSISTANT_PATH = '/api/orgs/{orgId}/assistant';
const ORG_PARAMS = { params: { path: { orgId: 'org-1' } } };

const widget: WidgetSettingsData = {
  publicKey: PUBLIC_KEY,
  color: '#2563eb',
  position: 'right',
  launcherLabel: null,
  allowedDomains: ['example.com'],
  testMode: false,
  hideBadge: false,
  installations: [],
};

const assistant = {
  name: 'Aria',
  tone: 'friendly',
  welcome: { pt: 'Olá!', en: 'Hello!' },
  fallback: { pt: 'Não sei.', en: 'I do not know.' },
  similarityThreshold: 0.7,
  handoffEnabled: true,
  extraInstructions: '',
};

type Role = 'owner' | 'admin' | 'agent';

function membership(role: Role, plan: 'free' | 'pro') {
  const base = buildMembership(role);
  return { ...base, organization: { ...base.organization, plan } };
}

function mockApi(role: Role = 'owner', plan: 'free' | 'pro' = 'free', saved = widget) {
  get.mockImplementation(async (path: string) => {
    if (path === '/api/me') {
      return apiData(buildMe([membership(role, plan)]));
    }
    return apiData(path === WIDGET_PATH ? saved : assistant);
  });
}

async function renderPage(role: Role = 'owner', plan: 'free' | 'pro' = 'free', saved = widget) {
  mockApi(role, plan, saved);
  const view = renderInSession(<WidgetSettings />);
  await screen.findByLabelText('Color');
  await screen.findByLabelText('Welcome message (English)');
  return view;
}

function previewRoot(): ShadowRoot | null {
  return document.querySelector('[data-widget-preview]')?.firstElementChild?.shadowRoot ?? null;
}

async function findPreview(): Promise<ShadowRoot> {
  await waitFor(() => expect(previewRoot()).not.toBeNull());
  return previewRoot() as ShadowRoot;
}

function accentOf(root: ShadowRoot): string | undefined {
  return root.querySelector<HTMLElement>('.r')?.style.getPropertyValue('--c');
}

function edit(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function save() {
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
}

describe('WidgetSettings', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    put.mockReset();
    post.mockReset();
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://relaybird.example');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(['owner', 'admin'] as const)(
    'RF-WID-08 %s sees the form pre-filled from the saved settings',
    async (role) => {
      await renderPage(role, 'free', {
        ...widget,
        color: '#16a34a',
        position: 'left',
        launcherLabel: 'Ask us',
        allowedDomains: ['example.com', '*.shop.example.com'],
        testMode: true,
      });

      expect(screen.getByLabelText('Color')).toHaveValue('#16a34a');
      expect(screen.getByLabelText('Side of the screen')).toHaveValue('left');
      expect(screen.getByLabelText('Launcher label (optional)')).toHaveValue('Ask us');
      expect(screen.getByLabelText('Domain 1')).toHaveValue('example.com');
      expect(screen.getByLabelText('Domain 2')).toHaveValue('*.shop.example.com');
      expect(screen.getByLabelText('Test mode')).toBeChecked();
      expect(get).toHaveBeenCalledWith(WIDGET_PATH, ORG_PARAMS);
    },
  );

  it('RF-WID-08 shows the defaults of a new widget with no domains', async () => {
    await renderPage('owner', 'free', { ...widget, allowedDomains: [] });

    expect(screen.getByLabelText('Color')).toHaveValue('#2563eb');
    expect(screen.getByLabelText('Side of the screen')).toHaveValue('right');
    expect(screen.getByLabelText('Launcher label (optional)')).toHaveValue('');
    expect(screen.getByText(/Until you add one, the widget runs nowhere/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Domain 1')).not.toBeInTheDocument();
  });

  it('RF-WID-08 a color with contrast under 4.5:1 shows the warning', async () => {
    await renderPage();
    expect(screen.getByText('Contrast with white: 5.16:1.')).toBeInTheDocument();
    expect(screen.queryByText(/under the recommended/)).not.toBeInTheDocument();

    edit('Color', '#facc15');

    expect(await screen.findByText(/under the recommended 4.5:1/)).toBeInTheDocument();
  });

  it('RF-WID-08 the color picker and the hex field stay in sync', async () => {
    await renderPage();

    fireEvent.change(screen.getByLabelText('Pick a color'), { target: { value: '#16a34a' } });

    await waitFor(() => expect(screen.getByLabelText('Color')).toHaveValue('#16a34a'));
  });

  it('RF-WID-08 rejects a color that is not a hex value', async () => {
    await renderPage();
    edit('Color', 'blue');

    save();

    expect(await screen.findByText('Enter a color such as #2563eb.')).toBeInTheDocument();
    expect(put).not.toHaveBeenCalled();
  });

  it('RF-WID-08 saving sends every field and shows the confirmation', async () => {
    const saved = {
      ...widget,
      color: '#16a34a',
      position: 'left' as const,
      launcherLabel: 'Ask us',
      allowedDomains: ['example.com', 'shop.example.com'],
    };
    put.mockResolvedValue(apiData(saved));
    await renderPage();
    edit('Color', '#16A34A');
    edit('Side of the screen', 'left');
    edit('Launcher label (optional)', '  Ask us ');
    fireEvent.click(screen.getByRole('button', { name: 'Add domain' }));
    edit('Domain 2', 'Shop.Example.com');

    save();

    await waitFor(() =>
      expect(put).toHaveBeenCalledWith(WIDGET_PATH, {
        ...ORG_PARAMS,
        body: {
          color: '#16a34a',
          position: 'left',
          launcherLabel: 'Ask us',
          allowedDomains: ['example.com', 'Shop.Example.com'],
          testMode: false,
          hideBadge: false,
        },
      }),
    );
    expect(await screen.findByText('Changes saved.')).toBeInTheDocument();
    expect(screen.getByLabelText('Domain 2')).toHaveValue('shop.example.com');
  });

  it('RF-WID-08 an empty launcher label is sent as null', async () => {
    put.mockResolvedValue(apiData(widget));
    await renderPage('owner', 'free', { ...widget, launcherLabel: 'Ask us' });
    edit('Launcher label (optional)', '   ');

    save();

    await waitFor(() =>
      expect(put).toHaveBeenCalledWith(WIDGET_PATH, {
        ...ORG_PARAMS,
        body: expect.objectContaining({ launcherLabel: null }),
      }),
    );
  });

  it('RF-WID-08 the label counter and the 30 character limit follow the API', async () => {
    await renderPage();
    edit('Launcher label (optional)', 'x'.repeat(31));

    save();

    expect(await screen.findByText('Use at most 30 characters.')).toBeInTheDocument();
    expect(put).not.toHaveBeenCalled();
  });

  it('RF-WID-08 the domains editor stops at 10 entries', async () => {
    const domains = Array.from({ length: 10 }, (_, index) => `site${index}.example.com`);
    await renderPage('owner', 'free', { ...widget, allowedDomains: domains });

    expect(screen.getByRole('button', { name: 'Add domain' })).toBeDisabled();
    expect(screen.getByText('You reached the limit of 10 domains.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove domain 10' }));

    expect(await screen.findByRole('button', { name: 'Add domain' })).toBeEnabled();
    expect(screen.queryByLabelText('Domain 10')).not.toBeInTheDocument();
  });

  it('RF-WID-08 removing a domain keeps the others in order', async () => {
    await renderPage('owner', 'free', {
      ...widget,
      allowedDomains: ['a.example.com', 'b.example.com', 'c.example.com'],
    });

    fireEvent.click(screen.getByRole('button', { name: 'Remove domain 1' }));

    await waitFor(() => expect(screen.queryByLabelText('Domain 3')).not.toBeInTheDocument());
    expect(screen.getByLabelText('Domain 1')).toHaveValue('b.example.com');
    expect(screen.getByLabelText('Domain 2')).toHaveValue('c.example.com');
  });

  it.each([
    ['https://example.com', 'Do not include a scheme such as https://.'],
    [
      'example.com/pricing',
      'Enter only the hostname, without a path, query, credentials or spaces.',
    ],
    ['example.com:8080', 'Do not include a port.'],
    ['intranet', 'Enter a valid hostname with at least two parts, such as example.com.'],
    ['', 'Enter a domain or remove this entry.'],
  ])('RF-WID-08 the domain %j is rejected like the API does', async (entry, message) => {
    await renderPage();
    edit('Domain 1', entry);

    save();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByLabelText('Domain 1')).toHaveAttribute('aria-invalid', 'true');
    expect(put).not.toHaveBeenCalled();
  });

  it('RF-WID-08 localhost needs test mode', async () => {
    put.mockResolvedValue(
      apiData({ ...widget, allowedDomains: ['localhost:3000'], testMode: true }),
    );
    await renderPage();
    edit('Domain 1', 'localhost:3000');

    save();

    expect(
      await screen.findByText('localhost and 127.0.0.1 are accepted only while test mode is on.'),
    ).toBeInTheDocument();
    expect(put).not.toHaveBeenCalled();

    fireEvent.click(screen.getByLabelText('Test mode'));
    save();

    await waitFor(() =>
      expect(put).toHaveBeenCalledWith(WIDGET_PATH, {
        ...ORG_PARAMS,
        body: expect.objectContaining({ allowedDomains: ['localhost:3000'], testMode: true }),
      }),
    );
  });

  it('RF-WID-08 the badge switch is disabled on the Free plan with the reason', async () => {
    put.mockResolvedValue(apiData(widget));
    await renderPage('owner', 'free', { ...widget, hideBadge: true });

    const badge = screen.getByLabelText('Hide the Powered by Relaybird badge');
    expect(badge).toBeDisabled();
    expect(badge).not.toBeChecked();
    expect(badge).toHaveAccessibleDescription(
      'Not available on the Free plan: the badge always shows.',
    );

    save();

    await waitFor(() =>
      expect(put).toHaveBeenCalledWith(WIDGET_PATH, {
        ...ORG_PARAMS,
        body: expect.objectContaining({ hideBadge: false }),
      }),
    );
  });

  it('RF-WID-08 the badge switch works on a paid plan', async () => {
    put.mockResolvedValue(apiData({ ...widget, hideBadge: true }));
    await renderPage('owner', 'pro');
    const badge = screen.getByLabelText('Hide the Powered by Relaybird badge');
    expect(badge).toBeEnabled();

    fireEvent.click(badge);
    save();

    await waitFor(() =>
      expect(put).toHaveBeenCalledWith(WIDGET_PATH, {
        ...ORG_PARAMS,
        body: expect.objectContaining({ hideBadge: true }),
      }),
    );
  });

  it('RF-UI-04 VALIDATION_FAILED fields map onto the domain inputs by index', async () => {
    put.mockResolvedValue(
      apiFailure(400, 'VALIDATION_FAILED', {
        fields: { 'allowedDomains.1': ['Domain is not allowed.'] },
      }),
    );
    await renderPage('owner', 'free', {
      ...widget,
      allowedDomains: ['example.com', 'other.example.com'],
    });

    save();

    expect(await screen.findByText('Domain is not allowed.')).toBeInTheDocument();
    expect(screen.getByLabelText('Domain 2')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Domain 1')).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('RF-WID-08 shows the API refusal by code', async () => {
    put.mockResolvedValue(apiFailure(403, 'FORBIDDEN'));
    await renderPage('admin');

    save();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You do not have permission to do this.',
    );
  });

  it('RF-WID-09 the snippet has the site script with the current key', async () => {
    await renderPage();

    const snippet = screen.getByLabelText('Installation snippet');
    expect(snippet).toHaveTextContent(
      `<script src="https://relaybird.example/widget.js" data-key="${PUBLIC_KEY}" async></script>`,
    );
  });

  it('RF-WID-09 the copy button writes the snippet and announces success', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Copy snippet' }));

    expect(await screen.findByText('Snippet copied.')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(
      `<script src="https://relaybird.example/widget.js" data-key="${PUBLIC_KEY}" async></script>`,
    );
    expect(screen.getByText('Snippet copied.').closest('[role="status"]')).not.toBeNull();
  });

  it('RF-WID-09 tells the user when the clipboard is not available', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Copy snippet' }));

    expect(
      await screen.findByText('Could not copy. Select the snippet and copy it manually.'),
    ).toBeInTheDocument();
  });

  it('RF-WID-09 rotating asks for confirmation and shows the new key', async () => {
    post.mockResolvedValue(apiData({ ...widget, publicKey: NEW_KEY }));
    await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Generate new key' }));
    const dialog = await screen.findByRole('dialog', { name: 'Generate a new key?' });
    expect(within(dialog).getByText(/stops working at once/)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Generate new key' }));

    expect(
      await screen.findByText('New key generated. Update the snippet on your site.'),
    ).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith('/api/orgs/{orgId}/widget/rotate-key', ORG_PARAMS);
    expect(screen.getByLabelText('Installation snippet')).toHaveTextContent(
      `data-key="${NEW_KEY}"`,
    );
    expect(screen.getByText(NEW_KEY, { selector: 'code' })).toBeInTheDocument();
  });

  it('RF-WID-09 cancelling the confirmation keeps the key', async () => {
    await renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Generate new key' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(post).not.toHaveBeenCalled();
    expect(screen.getByText(PUBLIC_KEY, { selector: 'code' })).toBeInTheDocument();
  });

  it('RF-WID-12 installations show the origin and the relative time', async () => {
    const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
    await renderPage('owner', 'free', {
      ...widget,
      installations: [{ origin: 'https://shop.example.com', lastSeenAt: threeHoursAgo }],
    });

    expect(screen.getByText('https://shop.example.com')).toBeInTheDocument();
    expect(screen.getByText('Last seen 3 hours ago')).toBeInTheDocument();
  });

  it('RF-WID-12 shows an empty state when no installation was detected', async () => {
    await renderPage();

    expect(screen.getByText(/No installations detected yet/)).toBeInTheDocument();
  });

  it('RF-WID-10 the welcome messages are edited through the assistant settings', async () => {
    put.mockResolvedValue(
      apiData({ ...assistant, welcome: { pt: 'Olá!', en: 'Welcome aboard!' } }),
    );
    await renderPage();
    expect(screen.getByLabelText('Welcome message (English)')).toHaveValue('Hello!');
    edit('Welcome message (English)', 'Welcome aboard!');

    fireEvent.click(screen.getByRole('button', { name: 'Save welcome messages' }));

    expect(await screen.findByText('Welcome messages saved.')).toBeInTheDocument();
    expect(put).toHaveBeenCalledWith(ASSISTANT_PATH, {
      ...ORG_PARAMS,
      body: { ...assistant, welcome: { pt: 'Olá!', en: 'Welcome aboard!' } },
    });
    expect(put).not.toHaveBeenCalledWith(WIDGET_PATH, expect.anything());
  });

  it('RF-WID-10 blocks a blank welcome message', async () => {
    await renderPage();
    edit('Welcome message (Portuguese)', '   ');

    fireEvent.click(screen.getByRole('button', { name: 'Save welcome messages' }));

    expect(await screen.findByText('This field is required.')).toBeInTheDocument();
    expect(put).not.toHaveBeenCalled();
  });

  it('RF-WID-08 the preview follows the color, the side, the label and the welcome text live', async () => {
    await renderPage();
    const root = await findPreview();
    expect(accentOf(root)).toBe('#2563eb');
    expect(root.querySelector('.l')).toHaveTextContent('Chat with us');
    expect(root.querySelector('.rb-bubble')).toHaveTextContent('Hello!');
    expect(root.querySelector('.r')).toHaveAttribute('data-side', 'right');

    edit('Color', '#16a34a');
    edit('Side of the screen', 'left');
    edit('Launcher label (optional)', 'Ask us');
    edit('Welcome message (English)', 'Welcome aboard!');

    await waitFor(() => expect(accentOf(root)).toBe('#16a34a'));
    await waitFor(() => expect(root.querySelector('.r')).toHaveAttribute('data-side', 'left'));
    await waitFor(() => expect(root.querySelector('.l')).toHaveTextContent('Ask us'));
    await waitFor(() =>
      expect(root.querySelector('.rb-bubble')).toHaveTextContent('Welcome aboard!'),
    );
    expect(root.querySelector('.rb-title')).toHaveTextContent('Aria');
    expect(root.querySelector('.rb-subtitle')).toHaveTextContent('Acme');
  });

  it('RF-WID-08 the preview keeps the last valid color while a hex value is being typed', async () => {
    await renderPage();
    const root = await findPreview();

    edit('Color', '#16a');

    await waitFor(() => expect(screen.getByLabelText('Color')).toHaveValue('#16a'));
    expect(accentOf(root)).toBe('#2563eb');
  });

  it('RF-WID-08 the preview shows the badge on the Free plan and follows the switch on a paid plan', async () => {
    const free = await renderPage('owner', 'free', { ...widget, hideBadge: true });
    const freeRoot = await findPreview();
    expect(freeRoot.querySelector('.rb-badge')).toHaveTextContent('Powered by Relaybird');
    free.unmount();

    await renderPage('owner', 'pro');
    const proRoot = await findPreview();
    expect(proRoot.querySelector('.rb-badge')).not.toBeNull();

    fireEvent.click(screen.getByLabelText('Hide the Powered by Relaybird badge'));

    await waitFor(() => expect(proRoot.querySelector('.rb-badge')).toBeNull());
  });

  it('RF-WID-08 the preview language can be switched to Portuguese', async () => {
    await renderPage();
    const root = await findPreview();

    edit('Preview language', 'pt');

    await waitFor(() => expect(root.querySelector('.rb-bubble')).toHaveTextContent('Olá!'));
    expect(root.querySelector('.l')).toHaveTextContent('Fale conosco');
  });

  it('RF-WID-08 the preview is not interactive and makes no request of its own', async () => {
    await renderPage();
    await findPreview();

    expect(document.querySelector('[data-widget-preview]')).toHaveAttribute('inert');
    expect(document.querySelector('iframe')).toBeNull();
    expect(post).not.toHaveBeenCalled();
  });

  it('RF-UI-02 an agent sees a no-access state and the widget is never requested', async () => {
    mockApi('agent');
    renderInSession(<WidgetSettings />);

    expect(await screen.findByText('You do not have access to this page')).toBeInTheDocument();
    expect(get).not.toHaveBeenCalledWith(WIDGET_PATH, expect.anything());
  });

  it('shows an error state and retries when the settings fail to load', async () => {
    let attempts = 0;
    get.mockImplementation(async (path: string) => {
      if (path === '/api/me') {
        return apiData(buildMe([membership('owner', 'free')]));
      }
      if (path === ASSISTANT_PATH) {
        return apiData(assistant);
      }
      attempts += 1;
      return attempts === 1 ? apiFailure(500, 'INTERNAL_ERROR') : apiData(widget);
    });
    renderInSession(<WidgetSettings />);

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    await waitFor(() => expect(screen.getByLabelText('Color')).toHaveValue('#2563eb'));
  });

  it('shows an error state for the welcome section when the assistant fails to load', async () => {
    get.mockImplementation(async (path: string) => {
      if (path === '/api/me') {
        return apiData(buildMe([membership('owner', 'free')]));
      }
      return path === ASSISTANT_PATH ? apiFailure(500, 'INTERNAL_ERROR') : apiData(widget);
    });
    renderInSession(<WidgetSettings />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong on our side');
    expect(screen.getByLabelText('Color')).toBeInTheDocument();
  });
});
