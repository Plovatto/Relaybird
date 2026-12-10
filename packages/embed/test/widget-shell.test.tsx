import { fireEvent, screen } from '@testing-library/dom';
import { createRef } from 'preact';
import { act } from 'preact/test-utils';
import { PoweredByBadge } from '../src/components/powered-by-badge';
import { PrivacyNotice } from '../src/components/privacy-notice';
import { WelcomeBubble } from '../src/components/welcome-bubble';
import { WidgetComposer } from '../src/components/widget-composer';
import { WidgetHeader } from '../src/components/widget-header';
import { WidgetPanel } from '../src/components/widget-panel';
import { renderUi } from './render';

describe('WidgetHeader', () => {
  it('RF-WID-02 shows the assistant name with the organization name', () => {
    renderUi(<WidgetHeader title="Aria" subtitle="Acme" closeLabel="Close chat" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Aria' })).toBeInTheDocument();
    expect(screen.getByText('Acme')).toBeInTheDocument();
  });

  it('RF-WID-11 the close button has its own label and calls onClose', () => {
    const onClose = vi.fn();
    renderUi(
      <WidgetHeader title="Aria" subtitle="Acme" closeLabel="Close chat" onClose={onClose} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Close chat' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows no close button without a close handler', () => {
    renderUi(<WidgetHeader title="Aria" subtitle="Acme" closeLabel="Close chat" />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('WelcomeBubble', () => {
  it('RF-WID-10 shows the welcome text under the assistant name', () => {
    renderUi(<WelcomeBubble author="Aria" text="Hi! How can I help?" />);

    expect(screen.getByText('Aria')).toBeInTheDocument();
    expect(screen.getByText('Hi! How can I help?')).toBeInTheDocument();
  });

  it('SEG-06 renders markup in the welcome text as plain text', () => {
    renderUi(<WelcomeBubble author="Aria" text="<img src=x onerror=alert(1)>" />);

    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
  });
});

describe('WidgetComposer', () => {
  const labels = {
    label: 'Your message',
    placeholder: 'Write your message',
    sendLabel: 'Send',
    charactersLabel: 'characters',
  };

  it('RNF-07 the message box has an accessible name and takes focus', () => {
    const ref = createRef<HTMLTextAreaElement>();
    renderUi(<WidgetComposer {...labels} textareaRef={ref} disabled />);

    const box = screen.getByRole('textbox', { name: 'Your message' });
    ref.current?.focus();

    expect(box).toHaveFocus();
    expect(box).toHaveAttribute('readonly');
  });

  it('RN-26 the counter describes the message box together with the notice', () => {
    renderUi(<WidgetComposer {...labels} describedBy="notice" />);

    const box = screen.getByRole('textbox', { name: 'Your message' });

    expect(screen.getByText('0/1000')).toBeInTheDocument();
    expect(box.getAttribute('aria-describedby')).toMatch(/^notice /);
  });

  it('keeps the send button off while the composer is disabled', () => {
    const onSubmit = vi.fn(() => Promise.resolve(true));
    renderUi(<WidgetComposer {...labels} onSubmit={onSubmit} disabled />);

    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    fireEvent.submit(screen.getByRole('textbox'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('RF-WID-05 submits the trimmed text through the handler and clears the box', async () => {
    const onSubmit = vi.fn(() => Promise.resolve(true));
    renderUi(<WidgetComposer {...labels} onSubmit={onSubmit} />);

    await act(async () => {
      fireEvent.input(screen.getByRole('textbox'), { target: { value: '  Hello  ' } });
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    });

    expect(onSubmit).toHaveBeenCalledWith('Hello');
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it('RF-WID-05 does not submit an empty message', async () => {
    const onSubmit = vi.fn(() => Promise.resolve(true));
    renderUi(<WidgetComposer {...labels} onSubmit={onSubmit} />);

    await act(async () => {
      fireEvent.submit(screen.getByRole('textbox'));
    });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('RF-WID-05 gives the text back when the handler reports a failure', async () => {
    const onSubmit = vi.fn(() => Promise.resolve(false));
    renderUi(<WidgetComposer {...labels} onSubmit={onSubmit} />);

    await act(async () => {
      fireEvent.input(screen.getByRole('textbox'), { target: { value: 'Hello' } });
    });
    await act(async () => {
      fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
    });

    expect(screen.getByRole('textbox')).toHaveValue('Hello');
  });
});

describe('PoweredByBadge', () => {
  it('RF-WID-08 links to the site in a new tab without opener access', () => {
    renderUi(<PoweredByBadge label="Powered by Relaybird" href="https://relaybird.example" />);

    const link = screen.getByRole('link', { name: 'Powered by Relaybird' });

    expect(link).toHaveAttribute('href', 'https://relaybird.example');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows plain text when there is no site address', () => {
    renderUi(<PoweredByBadge label="Powered by Relaybird" />);

    expect(screen.getByText('Powered by Relaybird')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

describe('WidgetPanel', () => {
  it('lays out the header, a polite conversation log and the footer', () => {
    renderUi(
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

describe('PrivacyNotice', () => {
  it('PRIV-02 shows the text with the id the composer points at', () => {
    renderUi(<PrivacyNotice id="notice" text="Do not share sensitive data." />);

    expect(screen.getByText('Do not share sensitive data.')).toHaveAttribute('id', 'notice');
  });
});
