import {
  chatReducer,
  initialChatState,
  type ChatAction,
  type ChatState,
} from '../src/chat/chat-state';
import { visitorEcho } from './chat-doubles';
import { visitorMessage } from './fixtures';

function run(actions: ChatAction[], from: ChatState = initialChatState): ChatState {
  return actions.reduce(chatReducer, from);
}

describe('chat reducer', () => {
  it('RF-AI-08 deltas build one streaming message that done replaces', () => {
    const state = run([
      { type: 'delta', messageId: 'a1', text: 'Orders ' },
      { type: 'delta', messageId: 'a1', text: 'ship.' },
    ]);

    expect(state.messages).toHaveLength(1);
    expect(state.messages[0]).toMatchObject({
      id: 'a1',
      status: 'streaming',
      content: 'Orders ship.',
    });

    const done = run(
      [{ type: 'done', message: visitorMessage({ id: 'a1', content: '**Orders** ship [1].' }) }],
      state,
    );

    expect(done.messages).toHaveLength(1);
    expect(done.messages[0]).toMatchObject({ status: 'final', content: '**Orders** ship [1].' });
  });

  it('RF-AI-08 a late delta never changes a final message', () => {
    const state = run([
      { type: 'done', message: visitorMessage({ id: 'a1', content: 'Final.' }) },
      { type: 'delta', messageId: 'a1', text: 'late' },
    ]);

    expect(state.messages[0]?.content).toBe('Final.');
  });

  it('RF-WID-05 the stored message replaces its pending copy by client id', () => {
    const state = run([
      { type: 'pending', clientId: 'c1', content: 'Hello' },
      { type: 'message', message: visitorEcho('Hello', 'm1'), clientId: 'c1' },
    ]);

    expect(state.pending).toEqual([]);
    expect(state.messages.map((message) => message.id)).toEqual(['m1']);
  });

  it('RF-WID-05 a message:new for the visitor settles the pending copy with the same text', () => {
    const state = run([
      { type: 'pending', clientId: 'c1', content: 'Hello' },
      { type: 'pending', clientId: 'c2', content: 'Other' },
      { type: 'message', message: visitorEcho('Hello', 'm1') },
      { type: 'message', message: visitorEcho('Hello', 'm1'), clientId: 'c1' },
    ]);

    expect(state.pending).toEqual([{ clientId: 'c2', content: 'Other' }]);
    expect(state.messages).toHaveLength(1);
  });

  it('RF-WID-05 a rejected message leaves only the other pending ones', () => {
    const state = run([
      { type: 'pending', clientId: 'c1', content: 'One' },
      { type: 'pending', clientId: 'c2', content: 'Two' },
      { type: 'rejected', clientId: 'c1' },
    ]);

    expect(state.pending).toEqual([{ clientId: 'c2', content: 'Two' }]);
  });

  it('RF-WID-04 restoring history keeps the order and the live messages after it', () => {
    const live = visitorMessage({ id: 'live', content: 'Live' });
    const state = run(
      [
        {
          type: 'restore',
          messages: [visitorEcho('Old question', 'q1'), visitorMessage({ id: 'a1' })],
          status: 'ai',
        },
      ],
      { ...initialChatState, messages: [live, visitorMessage({ id: 'a1', content: 'stale' })] },
    );

    expect(state.messages.map((message) => message.id)).toEqual(['q1', 'a1', 'live']);
    expect(state.messages[1]?.content).not.toBe('stale');
    expect(state.status).toBe('ai');
  });

  it('RF-WID-11 typing and status are plain flags', () => {
    const state = run([
      { type: 'typing', isTyping: true },
      { type: 'status', status: 'waiting' },
    ]);

    expect(state).toMatchObject({ typing: true, status: 'waiting' });
    expect(run([{ type: 'typing', isTyping: false }], state).typing).toBe(false);
  });

  it('RF-AI-10 feedback changes only the rated message', () => {
    const state = run([
      { type: 'done', message: visitorMessage({ id: 'a', canRate: true }) },
      { type: 'done', message: visitorMessage({ id: 'b', canRate: true }) },
      { type: 'feedback', messageId: 'a', value: 'helpful' },
    ]);

    expect(state.messages.map((message) => message.feedback)).toEqual(['helpful', null]);
    expect(
      run([{ type: 'feedback', messageId: 'a', value: null }], state).messages[0],
    ).toMatchObject({
      feedback: null,
    });
  });

  it('RF-WID-07 reset empties the conversation for a new one', () => {
    const state = run([
      { type: 'done', message: visitorMessage() },
      { type: 'status', status: 'closed' },
      { type: 'reset' },
    ]);

    expect(state).toEqual(initialChatState);
  });
});
