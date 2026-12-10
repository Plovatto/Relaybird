'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useId } from 'react';
import { Pill } from '@/components/states/pill';
import type { PlaygroundResult } from '@/lib/api/assistant';
import { cn } from '@/lib/cn';

type Chunk = PlaygroundResult['chunks'][number];

const SCORE_FORMAT = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
const PERCENT = 100;

const toPercent = (value: number) => `${Math.min(1, Math.max(0, value)) * PERCENT}%`;

type ChunkItemProps = Readonly<{ chunk: Chunk; threshold: number }>;

function ChunkItem({ chunk, threshold }: ChunkItemProps) {
  const t = useTranslations('Playground.chunks');
  const format = useFormatter();

  return (
    <li className="border-border bg-card flex flex-col gap-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <span className="text-muted-foreground text-xs font-medium">
            {t('position', { ordinal: format.number(chunk.ordinal) })}
          </span>
          <span className="text-sm font-medium break-words">{chunk.documentTitle}</span>
        </div>
        <Pill tone={chunk.passedThreshold ? 'success' : 'neutral'}>
          {chunk.passedThreshold ? t('passed') : t('below')}
        </Pill>
      </div>
      <div className="flex items-center gap-3">
        <div aria-hidden="true" className="bg-muted relative h-2 flex-1 rounded-full">
          <div
            className={cn(
              'h-full rounded-full',
              chunk.passedThreshold ? 'bg-primary' : 'bg-muted-foreground',
            )}
            style={{ width: toPercent(chunk.score) }}
          />
          <div
            className="bg-foreground absolute -inset-y-0.5 w-0.5"
            style={{ left: toPercent(threshold) }}
          />
        </div>
        <span className="min-w-24 text-end text-sm font-medium tabular-nums">
          {t('score', { score: format.number(chunk.score, SCORE_FORMAT) })}
        </span>
      </div>
      <p className="text-muted-foreground line-clamp-4 text-sm break-words whitespace-pre-wrap">
        {chunk.content}
      </p>
    </li>
  );
}

type ChunksPanelProps = Readonly<{
  chunks: PlaygroundResult['chunks'];
  threshold: number;
}>;

export function ChunksPanel({ chunks, threshold }: ChunksPanelProps) {
  const t = useTranslations('Playground.chunks');
  const format = useFormatter();
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <h2 id={titleId} className="text-base font-semibold">
        {t('title')}
      </h2>
      <p className="text-muted-foreground text-sm">
        {t('threshold', { threshold: format.number(threshold, SCORE_FORMAT) })}
      </p>
      {chunks.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t('empty')}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {chunks.map((chunk) => (
            <ChunkItem key={chunk.chunkId} chunk={chunk} threshold={threshold} />
          ))}
        </ol>
      )}
    </section>
  );
}
