import { fireEvent, screen, waitFor, within } from '@testing-library/dom';
import { act } from 'preact/test-utils';
import { VisitorError } from '../src/chat/visitor-error';
import { aiAnswer, connected, sendText, setup, type Setup } from './chat-harness';
import { embedConfig, visitorMessage } from './fixtures';

const TOKEN = 'vt_existing';

function restored(
  messages: ReturnType<typeof visitorMessage>[],
  status: 'ai' | 'waiting' | 'assigned' | 'closed' = 'ai',
): Setup['api'] {
  return {
    conversation: vi.fn(() =>
      Promise.resolve({
        conversation: { id: '22222222-2222-4222-8222-222222222222', status, messages },
      }),
    ),
  };
}

async function click(element: HTMLElement) {
  await act(async () => {
    fireEvent.click(element);
  });
}

function rateable(overrides = {}) {
  return aiAnswer({ canRate: true, ...overrides });
}

describe('embed chat feedback', () => {
  it('RF-AI-10 feedback toggles and clears', async () => {
    const { api } = setup({ token: TOKEN, api: restored([rateable()]) });
    const helpful = await screen.findByRole('button', { name: 'Helpful' });
    const notHelpful = screen.getByRole('button', { name: 'Not helpful' });
    expect(helpful).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('group', { name: 'Rate this answer' })).toBeInTheDocument();

    await click(helpful);
    expect(helpful).toHaveAttribute('aria-pressed', 'true');
    expect(api.feedback).toHaveBeenLastCalledWith(TOKEN, {
      messageId: 'answer-1',
      value: 'helpful',
    });

    await click(notHelpful);
    expect(helpful).toHaveAttribute('aria-pressed', 'false');
    expect(notHelpful).toHaveAttribute('aria-pressed', 'true');
    expect(api.feedback).toHaveBeenLastCalledWith(TOKEN, {
      messageId: 'answer-1',
      value: 'not_helpful',
    });

    await click(notHelpful);
    expect(notHelpful).toHaveAttribute('aria-pressed', 'false');
    expect(api.feedback).toHaveBeenLastCalledWith(TOKEN, { messageId: 'answer-1', value: null });
  });

  it('RF-AI-10 an earlier rating comes back pressed after a reload', async () => {
    setup({ token: TOKEN, api: restored([rateable({ feedback: 'helpful' })]) });

    expect(await screen.findByRole('button', { name: 'Helpful' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('RF-AI-10 a failed rating goes back to the earlier state and shows the error', async () => {
    const feedback = vi.fn(() => Promise.reject(new VisitorError('RATE_LIMITED', 30)));
    setup({ token: TOKEN, api: { ...restored([rateable()]), feedback } });
    const helpful = await screen.findByRole('button', { name: 'Helpful' });

    await click(helpful);

    expect(helpful).toHaveAttribute('aria-pressed', 'false');
    expect(await screen.findByRole('alert')).toHaveTextContent('Try again in 30 s');
  });

  it('RF-AI-10 answers that cannot be rated show no buttons', async () => {
    setup({ token: TOKEN, api: restored([aiAnswer()]) });

    await screen.findByText(/two business days/);

    expect(screen.queryByRole('group', { name: 'Rate this answer' })).not.toBeInTheDocument();
  });
});

describe('embed chat handoff', () => {
  const offered = () => aiAnswer({ offerHandoff: true, content: 'I could not find that.' });

  it('RF-AI-09 the handoff offer appears after two fallbacks and hands off', async () => {
    const { api } = setup({ token: TOKEN, api: restored([offered()]) });

    await click(await screen.findByRole('button', { name: 'Talk to a person' }));

    expect(api.handoff).toHaveBeenCalledWith(TOKEN, { reason: 'two_fallbacks' });
    expect(await screen.findByText(/A person will join/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Talk to a person' })).not.toBeInTheDocument();
  });

  it('RF-AI-09 the Talk to a person button hands off on request', async () => {
    const { api } = setup({ token: TOKEN, api: restored([aiAnswer()]) });

    await click(await screen.findByRole('button', { name: 'Talk to a person' }));

    expect(api.handoff).toHaveBeenCalledWith(TOKEN, { reason: 'visitor_request' });
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Your message' })).toHaveFocus(),
    );
  });

  it('RF-AI-09 Talk to a person is hidden when handoff is disabled', async () => {
    setup({
      token: TOKEN,
      api: restored([offered()]),
      chat: { config: embedConfig({ handoffEnabled: false }) },
    });

    await screen.findByText('I could not find that.');

    expect(screen.queryByRole('button', { name: 'Talk to a person' })).not.toBeInTheDocument();
  });

  it('RF-AI-09 Talk to a person is hidden before the first message', () => {
    setup();

    expect(screen.queryByRole('button', { name: 'Talk to a person' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'End conversation' })).not.toBeInTheDocument();
  });

  it('RF-WID-06 a handoff without agents online shows the contact form and focuses it', async () => {
    setup({
      token: TOKEN,
      api: {
        ...restored([aiAnswer()]),
        handoff: vi.fn(() => Promise.resolve({ status: 'waiting' as const, agentsOnline: false })),
      },
    });

    await click(await screen.findByRole('button', { name: 'Talk to a person' }));

    const form = await screen.findByRole('form', { name: 'Nobody is online right now' });
    await waitFor(() => expect(within(form).getByLabelText('Your name')).toHaveFocus());
    expect(within(form).getByLabelText('Your email')).toBeInTheDocument();
    expect(within(form).getByRole('checkbox')).not.toBeChecked();
  });

  async function openContactForm(api: Setup['api'] = {}) {
    const made = setup({
      token: TOKEN,
      api: {
        ...restored([aiAnswer()]),
        handoff: vi.fn(() => Promise.resolve({ status: 'waiting' as const, agentsOnline: false })),
        ...api,
      },
    });
    await click(await screen.findByRole('button', { name: 'Talk to a person' }));
    await screen.findByRole('form', { name: 'Nobody is online right now' });
    return made;
  }

  function fillContact() {
    void act(() => {
      fireEvent.input(screen.getByLabelText('Your name'), { target: { value: 'Maria' } });
      fireEvent.input(screen.getByLabelText('Your email'), {
        target: { value: 'maria@example.com' },
      });
    });
  }

  it('RN-27 the contact cannot be sent without consent', async () => {
    const { api } = await openContactForm();
    fillContact();

    await click(screen.getByRole('button', { name: 'Send contact' }));

    expect(api.contact).not.toHaveBeenCalled();
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toHaveAttribute('aria-invalid', 'true');
    expect(checkbox).toHaveFocus();
    expect(checkbox).toHaveAccessibleDescription('Tick the box to allow us to contact you.');
  });

  it('RN-27 the API CONSENT_REQUIRED maps to the checkbox', async () => {
    const contact = vi.fn(() => Promise.reject(new VisitorError('CONSENT_REQUIRED')));
    await openContactForm({ contact });
    fillContact();
    await click(screen.getByRole('checkbox'));

    await click(screen.getByRole('button', { name: 'Send contact' }));

    expect(await screen.findByText('Tick the box to allow us to contact you.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true');
  });

  it('RF-WID-06 the contact is sent with consent and confirmed', async () => {
    const { api } = await openContactForm();
    fillContact();
    await click(screen.getByRole('checkbox'));

    await click(screen.getByRole('button', { name: 'Send contact' }));

    expect(api.contact).toHaveBeenCalledWith(TOKEN, {
      name: 'Maria',
      email: 'maria@example.com',
      consent: true,
    });
    expect(await screen.findByText('Thanks! We will get back to you.')).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
  });

  it('RF-WID-06 another contact failure shows a general error', async () => {
    const contact = vi.fn(() => Promise.reject(new VisitorError('VALIDATION_FAILED')));
    await openContactForm({ contact });
    fillContact();
    await click(screen.getByRole('checkbox'));

    await click(screen.getByRole('button', { name: 'Send contact' }));

    expect(await screen.findByText(/could not be sent. Check the fields/)).toBeInTheDocument();
  });
});

describe('embed chat ending', () => {
  it('RF-WID-07 ending the conversation lets the visitor start a new one', async () => {
    const { api } = setup({ token: TOKEN, api: restored([aiAnswer()]) });
    await click(await screen.findByRole('button', { name: 'End conversation' }));
    expect(api.close).not.toHaveBeenCalled();
    const confirm = screen.getByRole('button', { name: 'Yes, end it' });
    expect(confirm).toHaveFocus();

    await click(confirm);

    expect(api.close).toHaveBeenCalledWith(TOKEN);
    const start = await screen.findByRole('button', { name: 'Start a new conversation' });
    await waitFor(() => expect(start).toHaveFocus());
    expect(screen.queryByRole('textbox', { name: 'Your message' })).not.toBeInTheDocument();

    await click(start);

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Your message' })).toHaveFocus(),
    );
    expect(screen.queryByText(/two business days/)).not.toBeInTheDocument();
  });

  it('RF-WID-07 keeping the chat closes the confirmation and returns focus', async () => {
    const { api } = setup({ token: TOKEN, api: restored([aiAnswer()]) });
    await click(await screen.findByRole('button', { name: 'End conversation' }));

    await click(screen.getByRole('button', { name: 'Keep chatting' }));

    expect(api.close).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'End conversation' })).toHaveFocus(),
    );
  });

  it('RF-WID-07 Escape cancels the confirmation', async () => {
    setup({ token: TOKEN, api: restored([aiAnswer()]) });
    await click(await screen.findByRole('button', { name: 'End conversation' }));

    await act(async () => {
      fireEvent.keyDown(screen.getByRole('button', { name: 'Yes, end it' }), { key: 'Escape' });
    });

    expect(screen.getByRole('button', { name: 'End conversation' })).toBeInTheDocument();
  });

  it('RF-WID-07 a conversation closed from outside shows the start button', async () => {
    const { fake } = setup({ token: TOKEN, api: restored([aiAnswer()]) });
    await connected(fake);

    void act(() => fake.status('closed'));

    expect(
      await screen.findByRole('button', { name: 'Start a new conversation' }),
    ).toBeInTheDocument();
  });

  it('RF-WID-07 a failed close keeps the conversation open and shows the error', async () => {
    const close = vi.fn(() => Promise.reject(new VisitorError('CONVERSATION_CLOSED')));
    setup({ token: TOKEN, api: { ...restored([aiAnswer()]), close } });
    await click(await screen.findByRole('button', { name: 'End conversation' }));

    await click(screen.getByRole('button', { name: 'Yes, end it' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Your message' })).toBeInTheDocument();
  });
});

describe('embed chat system messages', () => {
  const system = (content: string) =>
    visitorMessage({ id: `system-${content}`, authorType: 'system', content });

  it('RF-WID-07 system message keys render translated in English', async () => {
    setup({
      token: TOKEN,
      api: restored([aiAnswer(), system('handoff_requested'), system('closed_by_visitor')]),
    });

    expect(await screen.findByText('You asked to talk to a person.')).toBeInTheDocument();
    expect(screen.getByText('You ended this conversation.')).toBeInTheDocument();
    expect(screen.queryByText('handoff_requested')).not.toBeInTheDocument();
  });

  it('RF-WID-07 system message keys render translated in Portuguese', async () => {
    setup({
      token: TOKEN,
      locale: 'pt',
      api: restored([aiAnswer(), system('handoff_requested'), system('closed_by_visitor')]),
    });

    expect(await screen.findByText('Você pediu para falar com uma pessoa.')).toBeInTheDocument();
    expect(screen.getByText('Você encerrou esta conversa.')).toBeInTheDocument();
  });

  it('RF-WID-07 an unknown system key renders nothing', async () => {
    setup({ token: TOKEN, api: restored([aiAnswer(), system('phase_five_key')]) });

    await screen.findByText(/two business days/);

    expect(screen.queryByText('phase_five_key')).not.toBeInTheDocument();
  });

  it('RF-WID-04 the actions show after the first message is sent', async () => {
    const { fake } = setup();

    await sendText('Hello');

    expect(await screen.findByRole('button', { name: 'Talk to a person' })).toBeInTheDocument();
    expect(fake.connect).toHaveBeenCalled();
  });
});
