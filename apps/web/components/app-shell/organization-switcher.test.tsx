import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { SessionProvider } from '@/components/session/session-context';
import { CURRENT_ORG_STORAGE_KEY } from '@/components/session/use-stored-org-id';
import en from '@/messages/en.json';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { OrganizationSwitcher } from './organization-switcher';

const twoOrgs = buildMe([
  buildMembership('owner', 'org-1', 'Acme'),
  buildMembership('agent', 'org-2', 'Beta'),
]);

function renderSwitcher(me = twoOrgs, client = new QueryClient()) {
  return render(
    <NextIntlClientProvider locale="en" messages={en}>
      <QueryClientProvider client={client}>
        <SessionProvider me={me}>
          <OrganizationSwitcher collapsed={false} />
        </SessionProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

function getButton(name: string) {
  return screen.getByRole('button', { name: `Organization: ${name}` });
}

describe('OrganizationSwitcher', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('RF-UI-02 shows the current organization and lists every membership with its role', () => {
    renderSwitcher();

    expect(getButton('Acme')).toHaveAttribute('aria-haspopup', 'listbox');
    fireEvent.click(getButton('Acme'));

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(2);
    expect(options[0]).toHaveTextContent('AcmeOwner');
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(options[1]).toHaveTextContent('BetaAgent');
    expect(options[1]).toHaveAttribute('aria-selected', 'false');
  });

  it('RF-UI-02 focuses the current option on open and moves with arrows, Home and End', () => {
    renderSwitcher();
    fireEvent.click(getButton('Acme'));
    const listbox = screen.getByRole('listbox', { name: 'Organizations' });
    const [acme, beta] = screen.getAllByRole('option');
    const create = screen.getByRole('button', { name: 'Create organization' });

    expect(acme).toHaveFocus();
    fireEvent.keyDown(listbox, { key: 'ArrowDown' });
    expect(beta).toHaveFocus();
    fireEvent.keyDown(listbox, { key: 'ArrowDown' });
    expect(create).toHaveFocus();
    fireEvent.keyDown(listbox, { key: 'ArrowDown' });
    expect(acme).toHaveFocus();
    fireEvent.keyDown(listbox, { key: 'End' });
    expect(create).toHaveFocus();
    fireEvent.keyDown(listbox, { key: 'Home' });
    expect(acme).toHaveFocus();
  });

  it('RF-UI-02 Escape closes the list and returns focus to the button', () => {
    renderSwitcher();
    fireEvent.click(getButton('Acme'));

    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' });

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(getButton('Acme')).toHaveFocus();
  });

  it('RF-ORG-02 choosing an organization switches, stores it, closes and clears the old scope', () => {
    const client = new QueryClient();
    client.setQueryData(['org-1', 'members'], ['a']);
    renderSwitcher(twoOrgs, client);
    fireEvent.click(getButton('Acme'));

    fireEvent.click(screen.getByRole('option', { name: /Beta/ }));

    expect(getButton('Beta')).toHaveFocus();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(localStorage.getItem(CURRENT_ORG_STORAGE_KEY)).toBe('org-2');
    expect(client.getQueryData(['org-1', 'members'])).toBeUndefined();
  });

  it('RF-ORG-01 the list ends with a create organization entry that opens the dialog', () => {
    renderSwitcher();
    fireEvent.click(getButton('Acme'));
    const listbox = screen.getByRole('listbox');

    fireEvent.keyDown(listbox, { key: 'End' });
    const entry = screen.getByRole('button', { name: 'Create organization' });
    expect(entry).toHaveFocus();
    fireEvent.click(entry);

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Create organization' })).toBeInTheDocument();
  });

  it('RF-ORG-02 falls back to the first membership when the stored organization is gone', () => {
    localStorage.setItem(CURRENT_ORG_STORAGE_KEY, 'deleted-org');

    renderSwitcher();

    expect(getButton('Acme')).toBeInTheDocument();
  });

  it('labels the button when the user has no organization', () => {
    renderSwitcher(buildMe([]));

    expect(getButton('No organization')).toBeInTheDocument();
  });
});
