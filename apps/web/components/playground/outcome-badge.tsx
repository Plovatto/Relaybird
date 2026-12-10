'use client';

import { useTranslations } from 'next-intl';
import { Pill, type PillTone } from '@/components/states/pill';
import type { PlaygroundResult } from '@/lib/api/assistant';

export type PlaygroundOutcome = PlaygroundResult['outcome'];

const outcomeTones: Record<PlaygroundOutcome, PillTone> = {
  answered: 'success',
  cached: 'info',
  no_match: 'neutral',
  fallback: 'warning',
  quota_exceeded: 'danger',
  ai_unavailable: 'danger',
  handoff_requested: 'info',
};

export function OutcomeBadge({ outcome }: Readonly<{ outcome: PlaygroundOutcome }>) {
  const t = useTranslations('Playground.outcomes');

  return <Pill tone={outcomeTones[outcome]}>{t(outcome)}</Pill>;
}
