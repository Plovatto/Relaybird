'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useId } from 'react';
import { UsageMeter } from '@/components/usage/usage-meter';
import type { PlaygroundResult } from '@/lib/api/assistant';

type DetailRowProps = Readonly<{ label: string; value: string }>;

function DetailRow({ label, value }: DetailRowProps) {
  return (
    <div className="flex flex-col">
      <dt className="text-muted-foreground text-xs font-medium">{label}</dt>
      <dd className="text-sm font-medium break-words tabular-nums">{value}</dd>
    </div>
  );
}

export function RunDetails({ result }: Readonly<{ result: PlaygroundResult }>) {
  const t = useTranslations('Playground');
  const format = useFormatter();
  const titleId = useId();
  const { timings, model, quota } = result;
  const milliseconds = (count: number) =>
    t('details.milliseconds', { count: format.number(count) });

  return (
    <section
      aria-labelledby={titleId}
      className="border-border bg-card flex flex-col gap-4 rounded-xl border p-4"
    >
      <h2 id={titleId} className="text-base font-semibold">
        {t('details.title')}
      </h2>
      <dl className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-x-4 gap-y-3">
        {timings.rewriteMs > 0 ? (
          <DetailRow label={t('details.rewrite')} value={milliseconds(timings.rewriteMs)} />
        ) : null}
        <DetailRow label={t('details.search')} value={milliseconds(timings.searchMs)} />
        {timings.generationMs > 0 || model !== null ? (
          <DetailRow label={t('details.generation')} value={milliseconds(timings.generationMs)} />
        ) : null}
        <DetailRow label={t('details.total')} value={milliseconds(timings.totalMs)} />
        {model !== null ? <DetailRow label={t('details.model')} value={model} /> : null}
      </dl>
      <UsageMeter
        label={t('quota.label')}
        used={quota.used}
        limit={quota.limit}
        display={t('quota.value', {
          used: format.number(quota.used),
          limit: format.number(quota.limit),
        })}
      />
    </section>
  );
}
