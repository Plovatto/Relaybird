import { screen } from '@testing-library/dom';
import type { ComponentProps } from 'preact';
import { act } from 'preact/test-utils';
import { EmbedChat } from '../src/components/embed-chat';
import { WIDGET_DICTIONARY } from '../src/dictionary';
import { embedConfig, PUBLIC_KEY, type PublicWidgetConfig } from './fixtures';
import { renderUi } from './render';

const PARENT_ORIGIN = 'https://customer.example';

function renderChat(
  overrides: Partial<PublicWidgetConfig> = {},
  locale: 'en' | 'pt' = 'en',
  props: Partial<ComponentProps<typeof EmbedChat>> = {},
) {
  return renderUi(
    <EmbedChat
      config={embedConfig(overrides)}
      publicKey={PUBLIC_KEY}
      locale={locale}
      dictionary={WIDGET_DICTIONARY[locale]}
      siteUrl="https://relaybird.example"
      {...props}
    />,
  );
}

function createParent() {
  const frame = document.createElement('iframe');
  document.body.append(frame);
  const parent = frame.contentWindow;
  if (!parent) {
    throw new Error('the test iframe has no window');
  }
  vi.spyOn(parent, 'postMessage').mockImplementation(() => undefined);
  return parent;
}

function send(parent: Window, data: unknown) {
  void act(() => {
    window.dispatchEvent(
      new MessageEvent('message', { data, origin: PARENT_ORIGIN, source: parent }),
    );
  });
}

describe('EmbedChat', () => {
  it('RF-WID-10 shows the welcome text in the chosen locale', () => {
    renderChat();
    expect(screen.getByText('Hi! How can I help?')).toBeInTheDocument();
  });

  it('RF-WID-10 shows the Portuguese text and labels', () => {
    renderChat({}, 'pt');

    expect(screen.getByText('Olá! Como posso ajudar?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fechar chat' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Sua mensagem' })).toBeInTheDocument();
  });

  it('RF-WID-02 shows the assistant and organization names', () => {
    renderChat({ assistantName: 'Aria', organizationName: 'Acme' });

    expect(screen.getByRole('heading', { name: 'Aria' })).toBeInTheDocument();
    expect(screen.getByText('Acme')).toBeInTheDocument();
  });

  it('PRIV-02 the AI notice appears under the composer and describes it', () => {
    renderChat({}, 'pt');

    const composer = screen.getByRole('textbox', { name: 'Sua mensagem' });
    const notice = screen.getByText('Não compartilhe dados sensíveis. Respostas geradas por IA.');

    const position = composer.compareDocumentPosition(notice);

    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(composer).toHaveAccessibleDescription(expect.stringContaining(notice.textContent ?? ''));
  });

  it('RF-WID-08 shows the badge when the organization shows it', () => {
    renderChat({ showBadge: true });

    expect(screen.getByRole('link', { name: 'Powered by Relaybird' })).toHaveAttribute(
      'href',
      'https://relaybird.example',
    );
  });

  it('RF-WID-08 hides the badge when the config says so', () => {
    renderChat({ showBadge: false });

    expect(screen.queryByText('Powered by Relaybird')).not.toBeInTheDocument();
  });

  it('PRIV-02 shows the privacy link with the badge hidden', () => {
    renderChat({ showBadge: false });

    const link = screen.getByRole('link', { name: /^Privacy/ });

    expect(link).toHaveAttribute('href', 'https://relaybird.example/en/privacy');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveTextContent('(opens in a new tab)');
  });

  it('PRIV-02 points the privacy link to the pt page for Portuguese visitors', () => {
    renderChat({ showBadge: true }, 'pt');

    expect(screen.getByRole('link', { name: /^Privacidade/ })).toHaveAttribute(
      'href',
      'https://relaybird.example/pt/privacy',
    );
    expect(screen.getByRole('link', { name: 'Desenvolvido por Relaybird' })).toBeInTheDocument();
  });

  it('RF-WID-11 open from the loader moves focus to the composer', () => {
    const parent = createParent();
    renderChat({}, 'en', { parent });
    send(parent, {
      source: 'relaybird',
      type: 'init',
      publicKey: PUBLIC_KEY,
      pageUrl: `${PARENT_ORIGIN}/`,
    });

    send(parent, { source: 'relaybird', type: 'open' });

    expect(screen.getByRole('textbox', { name: 'Your message' })).toHaveFocus();
  });

  it('RF-WID-11 open from an unverified window does not move focus', () => {
    const parent = createParent();
    const stranger = createParent();
    renderChat({}, 'en', { parent });

    send(stranger, { source: 'relaybird', type: 'open' });

    expect(screen.getByRole('textbox', { name: 'Your message' })).not.toHaveFocus();
  });
});
