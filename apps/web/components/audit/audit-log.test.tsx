import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { apiClient } from '@/lib/api/client';
import { apiData, apiFailure } from '@/test-utils/api-result';
import { buildMe, buildMembership } from '@/test-utils/me-fixture';
import { renderInSession } from '@/test-utils/render-in-session';
import { AuditLog } from './audit-log';

vi.mock('@/lib/api/client', () => ({
  apiClient: { GET: vi.fn() },
}));

const get = vi.mocked(apiClient.GET) as unknown as ReturnType<typeof vi.fn>;

function buildEvent(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    type: 'auth.login',
    actor: { id: 'user-1', name: 'Ana Souza' },
    targetType: null,
    targetId: null,
    metadata: {},
    ip: '203.0.113.7',
    createdAt: '2026-03-10T02:30:00.000Z',
    ...overrides,
  };
}

type Query = Record<string, string | undefined>;

function mockAudit(
  handler: (query: Query) => unknown,
  role: 'owner' | 'admin' | 'agent' = 'owner',
) {
  const membership = buildMembership(role);
  get.mockImplementation(async (path: string, options?: { params?: { query?: object } }) => {
    if (path === '/api/me') {
      return apiData(buildMe([membership]));
    }
    return handler((options?.params?.query ?? {}) as Query);
  });
}

type AuditCall = [string, { params: { path: { orgId: string }; query: Query } }];

function auditCalls() {
  return (get.mock.calls as AuditCall[]).filter(([path]) => path === '/api/orgs/{orgId}/audit');
}

function lastQuery() {
  return auditCalls().at(-1)?.[1].params.query;
}

describe('AuditLog', () => {
  beforeEach(() => {
    localStorage.clear();
    get.mockReset();
  });

  it.each(['owner', 'admin'] as const)(
    'RF-ORG-11 %s sees the events with translated type, actor and IP',
    async (role) => {
      mockAudit(
        () =>
          apiData({
            items: [
              buildEvent('e1'),
              buildEvent('e2', { type: 'member.removed', actor: null, ip: null }),
            ],
            nextCursor: null,
          }),
        role,
      );
      renderInSession(<AuditLog />);

      const rows = await screen.findAllByRole('row');
      expect(within(rows[1] as HTMLElement).getByText('Login')).toBeInTheDocument();
      expect(within(rows[1] as HTMLElement).getByText('Ana Souza')).toBeInTheDocument();
      expect(within(rows[1] as HTMLElement).getByText('203.0.113.7')).toBeInTheDocument();
      expect(within(rows[2] as HTMLElement).getByText('Member removed')).toBeInTheDocument();
      expect(within(rows[2] as HTMLElement).getByText('Deleted user')).toBeInTheDocument();
      expect(within(rows[2] as HTMLElement).getByText('Not recorded')).toBeInTheDocument();
      expect(auditCalls()[0]?.[1].params.path).toEqual({ orgId: 'org-1' });
    },
  );

  it('RF-ORG-11 formats dates in the organization time zone', async () => {
    mockAudit(() => apiData({ items: [buildEvent('e1')], nextCursor: null }));
    renderInSession(<AuditLog />);

    expect(await screen.findByText('Mar 9, 2026, 11:30 PM')).toBeInTheDocument();
  });

  it('SEG-02 an agent never sees the section or requests the log', async () => {
    mockAudit(() => apiData({ items: [], nextCursor: null }), 'agent');
    renderInSession(<AuditLog />);

    await waitFor(() => expect(get).toHaveBeenCalledWith('/api/me'));
    expect(screen.queryByRole('heading', { name: 'Audit log' })).not.toBeInTheDocument();
    expect(auditCalls()).toHaveLength(0);
  });

  it('RF-ORG-11 changing the filters requests the log again with the new query', async () => {
    mockAudit(() => apiData({ items: [buildEvent('e1')], nextCursor: null }));
    renderInSession(<AuditLog />);
    await screen.findByRole('table');

    fireEvent.change(screen.getByLabelText('Event type'), {
      target: { value: 'auth.login_failed' },
    });
    await waitFor(() => expect(lastQuery()).toMatchObject({ type: 'auth.login_failed' }));

    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-03-10' } });
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-03-11' } });
    await waitFor(() =>
      expect(lastQuery()).toMatchObject({
        type: 'auth.login_failed',
        from: '2026-03-10T03:00:00.000Z',
        to: '2026-03-12T02:59:59.999Z',
      }),
    );
  });

  it('RF-ORG-11 load more appends the next page and hides when there is no cursor', async () => {
    mockAudit((query) =>
      query.cursor === 'cursor-2'
        ? apiData({ items: [buildEvent('e2', { type: 'invite.created' })], nextCursor: null })
        : apiData({ items: [buildEvent('e1')], nextCursor: 'cursor-2' }),
    );
    renderInSession(<AuditLog />);

    fireEvent.click(await screen.findByRole('button', { name: 'Load more' }));

    expect(await screen.findByRole('cell', { name: 'Invite created' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Login' })).toBeInTheDocument();
    expect(lastQuery()).toMatchObject({ cursor: 'cursor-2' });
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
  });

  it('RF-ORG-11 shows an empty state when no event matches', async () => {
    mockAudit(() => apiData({ items: [], nextCursor: null }));
    renderInSession(<AuditLog />);

    expect(await screen.findByText('No events found')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('RF-ORG-11 shows an error state and retries', async () => {
    let attempts = 0;
    mockAudit(() => {
      attempts += 1;
      return attempts === 1
        ? apiFailure(500, 'INTERNAL_ERROR')
        : apiData({ items: [buildEvent('e1')], nextCursor: null });
    });
    renderInSession(<AuditLog />);

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
});
