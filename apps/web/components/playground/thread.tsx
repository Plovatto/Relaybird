'use client';

import { useTranslations } from 'next-intl';
import type { PlaygroundTurn } from '@/lib/playground/history';
import { AnswerCard } from './answer-card';

type AskedQuestionProps = Readonly<{ text: string; rewritten: string | undefined }>;

function AskedQuestion({ text, rewritten }: AskedQuestionProps) {
  const t = useTranslations('Playground');

  return (
    <div className="bg-muted flex flex-col gap-1 rounded-xl px-4 py-3">
      <p className="text-muted-foreground text-xs font-medium">{t('askedQuestion')}</p>
      <p className="text-sm break-words whitespace-pre-wrap">{text}</p>
      {rewritten ? (
        <p className="text-muted-foreground text-sm break-words">
          {t('rewrittenAs', { question: rewritten })}
        </p>
      ) : null}
    </div>
  );
}

export function Thread({ turns }: Readonly<{ turns: readonly PlaygroundTurn[] }>) {
  const t = useTranslations('Playground');

  if (turns.length === 0) {
    return null;
  }

  return (
    <ol aria-label={t('thread')} className="flex flex-col gap-6">
      {turns.map(({ question, result }, index) => {
        const { standaloneQuestion } = result;

        return (
          <li key={`turn-${index}`} className="flex flex-col gap-3">
            <AskedQuestion
              text={question}
              rewritten={standaloneQuestion === question ? undefined : standaloneQuestion}
            />
            <AnswerCard result={result} />
          </li>
        );
      })}
    </ol>
  );
}
