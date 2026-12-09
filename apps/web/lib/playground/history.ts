import type { PlaygroundBody, PlaygroundResult } from '@/lib/api/assistant';

export const HISTORY_MAX_ITEMS = 6;
const HISTORY_CONTENT_MAX_LENGTH = 4000;

export type PlaygroundTurn = Readonly<{
  question: string;
  result: PlaygroundResult;
}>;

export function buildHistory(turns: readonly PlaygroundTurn[]): PlaygroundBody['history'] {
  const messages = turns.flatMap(({ question, result }): PlaygroundBody['history'] => {
    const user = { role: 'user' as const, content: question };
    if (!result.answer) {
      return [user];
    }
    return [
      user,
      { role: 'assistant', content: result.answer.slice(0, HISTORY_CONTENT_MAX_LENGTH) },
    ];
  });

  return messages.slice(-HISTORY_MAX_ITEMS);
}
