import { fireEvent, screen, waitFor } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { AssistantSettings } from './assistant-settings';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn(), PUT: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;
const put = vi.mocked(apiClient.PUT) as unknown as ReturnType<typeof vi.fn>;

const settings = {
  name: 'Aria',
  tone: 'friendly',
  welcome: { pt: 'Olá!', en: 'Hello!' },
  fallback: { pt: 'Não sei.', en: 'I do not know.' },
  similarityThreshold: 0.7,
  handoffEnabled: true,
  extraInstructions: '',
};

function mockApi(role: 'owner' | 'admin' | 'agent') {
  get.mockImplementation(async (path: string) =>
    path === '/api/me' ? apiData(buildMe([buildMembership(role)])) : apiData(settings),
  );
}

describe('AssistantSettings', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
    put.mockReset();
  });

  it.each(['owner', 'admin'] as const)(
    'RF-AI-01 %s sees the form pre-filled from the settings',
    async (role) => {
      mockApi(role);
      renderInSession(<AssistantSettings />);

      expect(await screen.findByLabelText('Assistant name')).toHaveValue('Aria');
      expect(screen.getByLabelText('Tone of voice')).toHaveValue('friendly');
      expect(screen.getByLabelText('Welcome message (English)')).toHaveValue('Hello!');
      expect(screen.getByLabelText('Fallback message (Portuguese)')).toHaveValue('Não sei.');
      expect(screen.getByLabelText('Similarity threshold')).toHaveValue('0.7');
      expect(screen.getByText('0.70')).toBeInTheDocument();
      expect(screen.getByLabelText('Offer a human handoff')).toBeChecked();
      expect(get).toHaveBeenCalledWith('/api/orgs/{orgId}/assistant', {
        params: { path: { orgId: 'org-1' } },
      });
    },
  );

  it('RF-AI-01 shows a character counter on the message fields', async () => {
    mockApi('owner');
    renderInSession(<AssistantSettings />);

    await screen.findByLabelText('Assistant name');

    expect(screen.getByText('4 of 40 characters')).toBeInTheDocument();
    expect(screen.getByText('6 of 300 characters')).toBeInTheDocument();
  });

  it('RF-AI-01 saving sends the edited values', async () => {
    mockApi('owner');
    const edited = {
      ...settings,
      tone: 'formal',
      similarityThreshold: 0.8,
      extraInstructions: 'Be brief.',
    };
    put.mockResolvedValue(apiData(edited));
    renderInSession(<AssistantSettings />);
    fireEvent.change(await screen.findByLabelText('Tone of voice'), {
      target: { value: 'formal' },
    });
    fireEvent.change(screen.getByLabelText('Similarity threshold'), {
      target: { value: '0.8' },
    });
    fireEvent.change(screen.getByLabelText('Extra instructions (optional)'), {
      target: { value: 'Be brief.' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Changes saved.');
    expect(put).toHaveBeenCalledWith('/api/orgs/{orgId}/assistant', {
      params: { path: { orgId: 'org-1' } },
      body: edited,
    });
  });

  it('RF-AI-01 blocks saving a blank welcome message', async () => {
    mockApi('owner');
    renderInSession(<AssistantSettings />);
    fireEvent.change(await screen.findByLabelText('Welcome message (Portuguese)'), {
      target: { value: '   ' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('This field is required.')).toBeInTheDocument();
    expect(put).not.toHaveBeenCalled();
  });

  it('RF-AI-01 shows the API refusal by code', async () => {
    mockApi('admin');
    put.mockResolvedValue(apiFailure(403, 'FORBIDDEN'));
    renderInSession(<AssistantSettings />);
    fireEvent.change(await screen.findByLabelText('Assistant name'), { target: { value: 'Nova' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You do not have permission to do this.',
    );
  });

  it('RF-UI-04 VALIDATION_FAILED fields map onto inputs', async () => {
    mockApi('owner');
    put.mockResolvedValue(
      apiFailure(400, 'VALIDATION_FAILED', {
        fields: { name: ['Name is not allowed.'], 'welcome.pt': ['Message is not allowed.'] },
      }),
    );
    renderInSession(<AssistantSettings />);
    fireEvent.change(await screen.findByLabelText('Assistant name'), { target: { value: 'Bad' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Name is not allowed.')).toBeInTheDocument();
    expect(screen.getByText('Message is not allowed.')).toBeInTheDocument();
    expect(screen.getByLabelText('Assistant name')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Welcome message (Portuguese)')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('RF-UI-02 an agent sees a no-access state and the settings are never requested', async () => {
    mockApi('agent');
    renderInSession(<AssistantSettings />);

    expect(await screen.findByText('You do not have access to this page')).toBeInTheDocument();
    expect(get).not.toHaveBeenCalledWith('/api/orgs/{orgId}/assistant', expect.anything());
  });

  it('shows an error state and retries when the settings fail to load', async () => {
    let attempts = 0;
    get.mockImplementation(async (path: string) => {
      if (path === '/api/me') {
        return apiData(buildMe([buildMembership('owner')]));
      }
      attempts += 1;
      return attempts === 1 ? apiFailure(500, 'INTERNAL_ERROR') : apiData(settings);
    });
    renderInSession(<AssistantSettings />);

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    await waitFor(() => expect(screen.getByLabelText('Assistant name')).toHaveValue('Aria'));
  });
});
