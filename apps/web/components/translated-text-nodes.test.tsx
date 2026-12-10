import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { useState } from 'react';
import { SubmitButton } from '@/components/forms/submit-button';
import { DocumentStatusBadge } from '@/components/knowledge/document-status-badge';
import { RecoveryCodes } from '@/components/recovery-codes/recovery-codes';
import { InviteLink } from '@/components/team/invite-link';
import en from '@/messages/en.json';

function translateTextNode(parent: HTMLElement, text: string, translated: string) {
  const node = Array.from(parent.childNodes).find(
    (child) => child.nodeType === Node.TEXT_NODE && child.textContent === text,
  );
  if (!node) {
    throw new Error(`No direct text node "${text}" in the element`);
  }
  const font = document.createElement('font');
  font.textContent = translated;
  parent.replaceChild(font, node);
}

function withIntl(ui: React.ReactNode) {
  return (
    <NextIntlClientProvider locale="en" messages={en}>
      {ui}
    </NextIntlClientProvider>
  );
}

function CopyHarness() {
  const [saved, setSaved] = useState(false);
  return <RecoveryCodes codes={['ABCDE-23456']} saved={saved} onSavedChange={setSaved} />;
}

describe('RF-UI-03 text nodes replaced by a page translator', () => {
  it('SubmitButton shows the spinner after its label was translated', () => {
    const { rerender } = render(<SubmitButton>Sign in</SubmitButton>);
    const button = screen.getByRole('button', { name: 'Sign in' });
    const label = button.querySelector('span');
    if (!label) {
      throw new Error('The label is not wrapped in an element');
    }
    translateTextNode(label, 'Sign in', 'Entrar');

    expect(() => rerender(<SubmitButton pending>Sign in</SubmitButton>)).not.toThrow();

    expect(button.querySelector('svg')).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('SubmitButton does not leave a bare text node next to the spinner slot', () => {
    render(<SubmitButton>Sign in</SubmitButton>);
    const button = screen.getByRole('button', { name: 'Sign in' });

    const bareText = Array.from(button.childNodes).filter(
      (child) => child.nodeType === Node.TEXT_NODE,
    );

    expect(bareText).toHaveLength(0);
  });

  it('DocumentStatusBadge shows the progress after its status label was translated', () => {
    const { container, rerender } = render(
      withIntl(<DocumentStatusBadge status="queued" progress={0} errorCode={null} />),
    );
    const pill = container.querySelector('span');
    if (!pill) {
      throw new Error('The badge has no pill element');
    }
    const label = pill.querySelector('span');
    if (!label) {
      throw new Error('The status label is not wrapped in an element');
    }
    translateTextNode(label, 'Queued', 'Na fila');

    expect(() =>
      rerender(
        withIntl(<DocumentStatusBadge status="processing" progress={40} errorCode={null} />),
      ),
    ).not.toThrow();

    expect(container).toHaveTextContent('40');
  });

  it('RecoveryCodes swaps the copy icon after its label was translated', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
    render(withIntl(<CopyHarness />));
    const button = screen.getByRole('button', { name: 'Copy all' });
    const label = button.querySelector('span');
    if (!label) {
      throw new Error('The label is not wrapped in an element');
    }
    translateTextNode(label, 'Copy all', 'Copiar tudo');

    fireEvent.click(button);

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Codes copied'));
  });

  it('InviteLink swaps the copy icon after its label was translated', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
    render(withIntl(<InviteLink url="https://app.example.com/invite/abc" />));
    const button = screen.getByRole('button', { name: en.Invites.copy });
    const label = button.querySelector('span');
    if (!label) {
      throw new Error('The label is not wrapped in an element');
    }
    translateTextNode(label, en.Invites.copy, 'Copiar');

    fireEvent.click(button);

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(en.Invites.copied));
  });
});
