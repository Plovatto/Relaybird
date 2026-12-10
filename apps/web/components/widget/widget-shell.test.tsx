import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { PoweredByBadge } from './powered-by-badge';
import { PrivacyNotice } from './privacy-notice';
import { UnavailablePanel } from './unavailable-panel';
import { WelcomeBubble } from './welcome-bubble';
import { WidgetComposer } from './widget-composer';
import { WidgetHeader } from './widget-header';
import { WidgetPanel } from './widget-panel';

describe('WidgetHeader', () => {
  it('RF-WID-02 shows the assistant name with the organization name', () => {
    render(<WidgetHeader title="Aria" subtitle="Acme" closeLabel="Close chat" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Aria' })).toBeInTheDocument();
    expect(screen.getByText('Acme')).toBeInTheDocument();
  });

  it('RF-WID-11 the close button has its own label and calls onClose', () => {
    const onClose = vi.fn();
    render(<WidgetHeader title="Aria" subtitle="Acme" closeLabel="Close chat" onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: 'Close chat' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows no close button without a close handler', () => {
    render(<WidgetHeader title="Aria" subtitle="Acme" closeLabel="Close chat" />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('WelcomeBubble', () => {
  it('RF-WID-10 shows the welcome text under the assistant name', () => {
    render(<WelcomeBubble author="Aria" text="Hi! How can I help?" />);

    expect(screen.getByText('Aria')).toBeInTheDocument();
    expect(screen.getByText('Hi! How can I help?')).toBeInTheDocument();
  });

  it('SEG-06 renders markup in the welcome text as plain text', () => {
    render(<WelcomeBubble author="Aria" text="<img src=x onerror=alert(1)>" />);

    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
  });
});

describe('WidgetComposer', () => {
  it('RNF-07 the message box has an accessible name and takes focus', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(
      <WidgetComposer
        label="Your message"
        placeholder="Write your message"
        sendLabel="Send"
        textareaRef={ref}
        disabled
      />,
    );

    const box = screen.getByRole('textbox', { name: 'Your message' });
    ref.current?.focus();

    expect(box).toHaveFocus();
    expect(box).toHaveAttribute('readonly');
  });

  it('keeps the send button off while the composer is disabled', () => {
    const onSubmit = vi.fn();
    render(
      <WidgetComposer
        label="Your message"
        placeholder="Write"
        sendLabel="Send"
        onSubmit={onSubmit}
        disabled
      />,
    );

    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    fireEvent.submit(screen.getByRole('textbox'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits through the handler when it is enabled', () => {
    const onSubmit = vi.fn();
    render(
      <WidgetComposer
        label="Your message"
        placeholder="Write"
        sendLabel="Send"
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe('PoweredByBadge', () => {
  it('RF-WID-08 links to the site in a new tab without opener access', () => {
    render(<PoweredByBadge label="Powered by Relaybird" href="https://relaybird.example" />);

    const link = screen.getByRole('link', { name: 'Powered by Relaybird' });

    expect(link).toHaveAttribute('href', 'https://relaybird.example');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows plain text when there is no site address', () => {
    render(<PoweredByBadge label="Powered by Relaybird" />);

    expect(screen.getByText('Powered by Relaybird')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

describe('WidgetPanel', () => {
  it('lays out the header, a polite conversation log and the footer', () => {
    render(
      <WidgetPanel header={<p>head</p>} messagesLabel="Conversation" footer={<p>foot</p>}>
        <p>body</p>
      </WidgetPanel>,
    );

    const log = screen.getByRole('log', { name: 'Conversation' });

    expect(log).toHaveAttribute('aria-live', 'polite');
    expect(log).toHaveTextContent('body');
    expect(screen.getByText('head')).toBeInTheDocument();
    expect(screen.getByText('foot')).toBeInTheDocument();
  });
});

describe('UnavailablePanel', () => {
  it('RN-19 explains that the chat is unavailable and offers no action', () => {
    render(
      <UnavailablePanel title="Chat unavailable" text="This chat is not available right now." />,
    );

    expect(screen.getByRole('heading', { name: 'Chat unavailable' })).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});

describe('PrivacyNotice', () => {
  it('PRIV-02 shows the text with the id the composer points at', () => {
    render(<PrivacyNotice id="notice" text="Do not share sensitive data." />);

    expect(screen.getByText('Do not share sensitive data.')).toHaveAttribute('id', 'notice');
  });
});
