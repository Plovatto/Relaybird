import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { apiData } from '@/test-utils/api-result';
import { createFakeRealtime } from '@/test-utils/fake-realtime';
import { buildMe } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { PresenceControl } from './presence-control';

vi.mock('@/lib/api/client', () => ({ apiClient: { GET: vi.fn() } }));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;

const OWN_ID = 'membership-org-1';
const TEAMMATE_ID = 'membership-teammate';

function presenceList(ownStatus: 'online' | 'away' | 'offline' = 'online') {
  return {
    items: [
      { membershipId: OWN_ID, displayName: 'Ana Souza', status: ownStatus, lastSeenAt: null },
      { membershipId: TEAMMATE_ID, displayName: 'Bruno', status: 'offline', lastSeenAt: null },
    ],
  };
}

function setup(
  status: 'connected' | 'disconnected' = 'connected',
  own: 'online' | 'away' = 'online',
) {
  get.mockImplementation((path: string) =>
    Promise.resolve(path === '/api/me' ? apiData(buildMe()) : apiData(presenceList(own))),
  );
  const realtime = createFakeRealtime(status);
  renderInSession(<PresenceControl />, { realtime: realtime.value });
  return realtime;
}

describe('PresenceControl', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('RF-HUM-07 choosing Away sends presence:set and shows Away', async () => {
    const realtime = setup();

    fireEvent.click(await screen.findByRole('button', { name: /Online/ }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Away' }));

    await waitFor(() =>
      expect(realtime.emit).toHaveBeenCalledWith('presence:set', { status: 'away' }),
    );
    expect(await screen.findByRole('button', { name: /Away/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: 'Away' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  it('RF-HUM-07 a rejected presence:set shows an error and keeps the status', async () => {
    const realtime = setup();
    realtime.emit.mockResolvedValue({ ok: false });

    fireEvent.click(await screen.findByRole('button', { name: /Online/ }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Away' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not change your status');
    expect(screen.getByRole('menuitemradio', { name: 'Online' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  it('RF-HUM-07 the saved choice is shown on load', async () => {
    setup('connected', 'away');

    expect(await screen.findByRole('button', { name: /Away/ })).toBeInTheDocument();
  });

  it('RF-HUM-07 disconnected shows Offline', async () => {
    setup('disconnected');

    expect(await screen.findByRole('button', { name: /Offline/ })).toBeInTheDocument();
  });

  it('RF-HUM-07 presence:update changes a teammate status in the team list', async () => {
    const realtime = setup();

    fireEvent.click(await screen.findByRole('button', { name: /Online/ }));
    const team = await screen.findByRole('region', { name: 'Team' });
    await within(team).findByText('Bruno');
    expect(within(team).getByText('Bruno').closest('li')).toHaveTextContent('Offline');

    realtime.emitEvent('presence:update', { membershipId: TEAMMATE_ID, status: 'away' });

    await waitFor(() =>
      expect(within(team).getByText('Bruno').closest('li')).toHaveTextContent('Away'),
    );
  });

  it('RNF-07 the status is announced by text and not only by color', async () => {
    setup();

    const button = await screen.findByRole('button', { name: /Online/ });
    expect(button).toHaveTextContent('Online');
    expect(button).toHaveAttribute('title', 'Your status: Online');
    expect(button.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('RF-UI-01 team entries expose status as text and mark the own entry', async () => {
    setup();

    fireEvent.click(await screen.findByRole('button', { name: /Online/ }));
    const team = await screen.findByRole('region', { name: 'Team' });

    const own = (await within(team).findByText(/Ana Souza/)).closest('li');
    expect(own).toHaveTextContent('(you)');
    expect(own).toHaveTextContent('Online');
  });

  it('keeps the presence messages in step between English and Portuguese', () => {
    const keys = (value: unknown, prefix = ''): string[] =>
      Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
        typeof child === 'object' && child !== null
          ? keys(child, `${prefix}${key}.`)
          : [`${prefix}${key}`],
      );

    expect(keys(pt.Presence).sort()).toEqual(keys(en.Presence).sort());
    expect(keys(pt.MyOrganizations.displayName).sort()).toEqual(
      keys(en.MyOrganizations.displayName).sort(),
    );
  });
});
