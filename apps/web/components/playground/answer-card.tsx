'use client';

import { useTranslations } from 'next-intl';
import { SafeMarkdown } from '@/components/markdown/safe-markdown';
import type { PlaygroundResult } from '@/lib/api/assistant';
import { CitationMarker } from './citation-marker';
import { OutcomeBadge } from './outcome-badge';

type AnswerCardProps = Readonly<{ result: PlaygroundResult }>;

export function AnswerCard({ result }: AnswerCardProps) {
  const t = useTranslations('Playground');

  const renderCitation = (ordinal: number) => {
    const citation = result.citations.find((candidate) => candidate.ordinal === ordinal);
    return citation ? <CitationMarker citation={citation} /> : `[${ordinal}]`;
  };

  return (
    <article className="border-border bg-card flex flex-col gap-3 rounded-xl border p-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{t('answerTitle')}</h2>
        <OutcomeBadge outcome={result.outcome} />
      </header>
      <p className="text-muted-foreground text-sm">{t(`outcomeDescriptions.${result.outcome}`)}</p>
      {result.answer ? <SafeMarkdown text={result.answer} renderCitation={renderCitation} /> : null}
      {result.handoff ? <p className="text-muted-foreground text-sm">{t('handoffNote')}</p> : null}
    </article>
  );
}
