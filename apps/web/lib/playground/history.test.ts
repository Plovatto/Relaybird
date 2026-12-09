import { buildPlaygroundResult } from '@/test-utils/playground-fixture';
import { buildHistory, HISTORY_MAX_ITEMS, type PlaygroundTurn } from './history';

function turn(question: string, answer: string): PlaygroundTurn {
  return { question, result: buildPlaygroundResult({ answer }) };
}

describe('buildHistory', () => {
  it('RF-AI-02 sends each turn as a user message followed by the assistant answer', () => {
    expect(buildHistory([turn('When do orders ship?', 'Within two days. [1]')])).toEqual([
      { role: 'user', content: 'When do orders ship?' },
      { role: 'assistant', content: 'Within two days. [1]' },
    ]);
  });

  it('RF-AI-02 keeps only the last six messages', () => {
    const turns = [1, 2, 3, 4].map((number) => turn(`question ${number}`, `answer ${number}`));

    const history = buildHistory(turns);

    expect(history).toHaveLength(HISTORY_MAX_ITEMS);
    expect(history[0]).toEqual({ role: 'user', content: 'question 2' });
    expect(history.at(-1)).toEqual({ role: 'assistant', content: 'answer 4' });
  });

  it('RF-AI-02 leaves out an empty answer so the message stays valid', () => {
    expect(buildHistory([turn('Can I talk to a person?', '')])).toEqual([
      { role: 'user', content: 'Can I talk to a person?' },
    ]);
  });

  it('RF-AI-02 cuts an answer to the 4,000-character limit of the API', () => {
    const [, assistant] = buildHistory([turn('Question', 'a'.repeat(4500))]);

    expect(assistant?.content).toHaveLength(4000);
  });

  it('RF-AI-02 sends no history before the first question', () => {
    expect(buildHistory([])).toEqual([]);
  });
});
