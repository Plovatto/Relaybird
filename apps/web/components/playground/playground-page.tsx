'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { LuLoaderCircle } from 'react-icons/lu';
import { RequirePermission } from '@/components/session/require-permission';
import { useCurrentOrg } from '@/components/session/session-context';
import { type PlaygroundResult, usePlaygroundAsk } from '@/lib/api/assistant';
import { AnswerCard } from './answer-card';
import { ChunksPanel } from './chunks-panel';
import { QuestionForm, type QuestionInput } from './question-form';
import { RunDetails } from './run-details';

type Turn = Readonly<{ question: string; result: PlaygroundResult }>;

function AskedQuestion({ text }: Readonly<{ text: string }>) {
  const t = useTranslations('Playground');

  return (
    <div className="flex flex-col gap-1">
      <p className="text-muted-foreground text-xs font-medium">{t('askedQuestion')}</p>
      <p className="text-sm break-words whitespace-pre-wrap">{text}</p>
    </div>
  );
}

function PlaygroundSession({ orgId }: Readonly<{ orgId: string }>) {
  const t = useTranslations('Playground');
  const ask = usePlaygroundAsk(orgId);
  const [turn, setTurn] = useState<Turn | null>(null);

  const onAsk = async ({ question, locale }: QuestionInput) => {
    const result = await ask.mutateAsync({ question, locale, history: [] });
    setTurn({ question, result });
  };

  return (
    <>
      <QuestionForm onSubmit={onAsk} />
      {ask.isPending ? (
        <div
          role="status"
          aria-busy="true"
          className="text-muted-foreground flex items-center gap-2 text-sm"
        >
          <LuLoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
          {t('asking')}
        </div>
      ) : null}
      {turn && !ask.isPending ? (
        <>
          <AskedQuestion text={turn.question} />
          <AnswerCard result={turn.result} />
          <ChunksPanel chunks={turn.result.chunks} threshold={turn.result.threshold} />
          <RunDetails result={turn.result} />
        </>
      ) : null}
    </>
  );
}

export function PlaygroundPage() {
  const t = useTranslations('Playground');
  const currentOrg = useCurrentOrg();

  return (
    <RequirePermission permission="assistant:test">
      <section aria-labelledby="playground-title" className="flex max-w-3xl flex-col gap-4">
        <h1 id="playground-title" className="text-xl font-semibold">
          {t('title')}
        </h1>
        <p className="text-muted-foreground text-sm">{t('description')}</p>
        {currentOrg ? (
          <PlaygroundSession key={currentOrg.organization.id} orgId={currentOrg.organization.id} />
        ) : null}
      </section>
    </RequirePermission>
  );
}
