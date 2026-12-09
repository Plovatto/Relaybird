'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { LuLoaderCircle } from 'react-icons/lu';
import { RequirePermission } from '@/components/session/require-permission';
import { useCurrentOrg } from '@/components/session/session-context';
import { usePlaygroundAsk } from '@/lib/api/assistant';
import { buildHistory, type PlaygroundTurn } from '@/lib/playground/history';
import { AnswerAnnouncement } from './answer-announcement';
import { ChunksPanel } from './chunks-panel';
import { QuestionForm, type QuestionInput } from './question-form';
import { RunDetails } from './run-details';
import { Thread } from './thread';

function PlaygroundSession({ orgId }: Readonly<{ orgId: string }>) {
  const t = useTranslations('Playground');
  const ask = usePlaygroundAsk(orgId);
  const [turns, setTurns] = useState<readonly PlaygroundTurn[]>([]);
  const latest = turns.at(-1);

  const onAsk = async ({ question, locale }: QuestionInput) => {
    const result = await ask.mutateAsync({ question, locale, history: buildHistory(turns) });
    setTurns((current) => [...current, { question, result }]);
  };

  const onClear = () => {
    ask.reset();
    setTurns([]);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
      <div className="flex flex-col gap-4">
        <AnswerAnnouncement turns={turns} />
        <Thread turns={turns} />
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
        <QuestionForm
          onSubmit={onAsk}
          onClear={onClear}
          canClear={turns.length > 0 && !ask.isPending}
        />
      </div>
      {latest ? (
        <div className="flex flex-col gap-4">
          <ChunksPanel chunks={latest.result.chunks} threshold={latest.result.threshold} />
          <RunDetails result={latest.result} />
        </div>
      ) : null}
    </div>
  );
}

export function PlaygroundPage() {
  const t = useTranslations('Playground');
  const currentOrg = useCurrentOrg();

  return (
    <RequirePermission permission="assistant:test">
      <section aria-labelledby="playground-title" className="flex max-w-6xl flex-col gap-4">
        <h1 id="playground-title" className="text-xl font-semibold">
          {t('title')}
        </h1>
        <p className="text-muted-foreground max-w-3xl text-sm">{t('description')}</p>
        {currentOrg ? (
          <PlaygroundSession key={currentOrg.organization.id} orgId={currentOrg.organization.id} />
        ) : null}
      </section>
    </RequirePermission>
  );
}
