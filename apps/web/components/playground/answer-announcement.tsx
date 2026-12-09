'use client';

import { useTranslations } from 'next-intl';
import type { PlaygroundTurn } from '@/lib/playground/history';

export function AnswerAnnouncement({ turns }: Readonly<{ turns: readonly PlaygroundTurn[] }>) {
  const t = useTranslations('Playground');
  const latest = turns.at(-1);

  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {latest ? (
        <span key={`announcement-${turns.length}`}>
          {t('announcement', {
            outcome: t(`outcomes.${latest.result.outcome}`),
            answer: latest.result.answer || t(`outcomeDescriptions.${latest.result.outcome}`),
          })}
        </span>
      ) : null}
    </div>
  );
}
