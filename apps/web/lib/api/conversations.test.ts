import type { InfiniteData } from '@tanstack/react-query';
import { buildConversationUpsert } from '@/test-utils/staff-fixtures';
import {
  applyConversationUpsert,
  belongsToTab,
  type ConversationPage,
  type ConversationSummary,
} from './conversations';

function summary(overrides: Partial<ConversationSummary> = {}): ConversationSummary {
  return buildConversationUpsert(overrides);
}

function pages(items: ConversationSummary[], nextCursor: string | null = null) {
  const data: InfiniteData<ConversationPage, string | undefined> = {
    pages: [{ items, nextCursor }],
    pageParams: [undefined],
  };
  return data;
}

const ids = (data: InfiniteData<ConversationPage, string | undefined>) =>
  data.pages.flatMap((page) => page.items.map((item) => item.id));

describe('belongsToTab', () => {
  it('RF-HUM-01 each tab takes the conversations of its rule', () => {
    const waiting = summary({ status: 'waiting' });
    const mine = summary({
      status: 'assigned',
      assignee: { membershipId: 'mem-1', displayName: 'Bia' },
    });
    const theirs = summary({
      status: 'assigned',
      assignee: { membershipId: 'mem-2', displayName: 'Caio' },
    });
    const closed = summary({ status: 'closed' });

    expect(belongsToTab('queue', waiting, 'mem-1')).toBe(true);
    expect(belongsToTab('queue', mine, 'mem-1')).toBe(false);
    expect(belongsToTab('mine', mine, 'mem-1')).toBe(true);
    expect(belongsToTab('mine', theirs, 'mem-1')).toBe(false);
    expect(belongsToTab('all', theirs, 'mem-1')).toBe(true);
    expect(belongsToTab('all', closed, 'mem-1')).toBe(false);
    expect(belongsToTab('closed', closed, 'mem-1')).toBe(true);
  });
});

describe('applyConversationUpsert', () => {
  it('RF-HUM-01 the queue is first in, first out by handoff time', () => {
    const early = summary({ id: 'a', handoffAt: '2026-12-10T09:00:00.000Z' });
    const late = summary({ id: 'b', handoffAt: '2026-12-10T11:00:00.000Z' });
    const middle = summary({ id: 'c', handoffAt: '2026-12-10T10:00:00.000Z' });

    const result = applyConversationUpsert(pages([early, late]), 'queue', middle, 'mem-1');

    expect(ids(result)).toEqual(['a', 'c', 'b']);
  });

  it('RF-HUM-01 an upsert removes the conversation from a tab it no longer belongs to', () => {
    const waiting = summary({ id: 'a' });
    const claimed = summary({
      id: 'a',
      status: 'assigned',
      assignee: { membershipId: 'mem-2', displayName: 'Caio' },
    });

    expect(ids(applyConversationUpsert(pages([waiting]), 'queue', claimed, 'mem-1'))).toEqual([]);
    expect(ids(applyConversationUpsert(pages([]), 'all', claimed, 'mem-1'))).toEqual(['a']);
  });

  it('RF-HUM-01 the most recent activity goes to the top of the all tab', () => {
    const older = summary({ id: 'a', lastMessageAt: '2026-12-10T09:00:00.000Z' });
    const newer = summary({ id: 'b', lastMessageAt: '2026-12-10T12:00:00.000Z' });

    const result = applyConversationUpsert(pages([older]), 'all', newer, 'mem-1');

    expect(ids(result)).toEqual(['b', 'a']);
  });

  it('keeps a conversation that sorts past the loaded pages out of a list with more pages', () => {
    const loaded = summary({ id: 'a', lastMessageAt: '2026-12-10T12:00:00.000Z' });
    const stale = summary({ id: 'b', lastMessageAt: '2026-12-01T12:00:00.000Z' });

    const result = applyConversationUpsert(pages([loaded], 'cursor'), 'all', stale, 'mem-1');

    expect(ids(result)).toEqual(['a']);
  });

  it('replaces an existing item without duplicating it', () => {
    const before = summary({ id: 'a', lastMessage: null });
    const after = summary({ id: 'a' });

    const result = applyConversationUpsert(pages([before]), 'all', after, 'mem-1');

    expect(result.pages[0]?.items).toEqual([after]);
  });
});
