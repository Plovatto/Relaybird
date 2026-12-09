import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { buildPlaygroundResult } from '@/test-utils/playground-fixture';
import { AnswerCard } from './answer-card';
import { ChunksPanel } from './chunks-panel';
import type { PlaygroundOutcome } from './outcome-badge';

const OUTCOMES: PlaygroundOutcome[] = [
  'answered',
  'cached',
  'no_match',
  'fallback',
  'quota_exceeded',
  'ai_unavailable',
  'handoff_requested',
];

type TestLocale = 'en' | 'pt';

const CASES = (['en', 'pt'] as const).flatMap((locale) =>
  OUTCOMES.map((outcome) => [locale, outcome] as const),
);

function renderIn(locale: TestLocale, ui: ReactNode) {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : pt}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe('AnswerCard', () => {
  it.each(CASES)('RF-AI-12 %s shows the badge and text of the %s outcome', (locale, outcome) => {
    const messages = locale === 'en' ? en : pt;
    renderIn(locale, <AnswerCard result={buildPlaygroundResult({ outcome })} />);

    expect(screen.getByText(messages.Playground.outcomes[outcome])).toBeInTheDocument();
    expect(screen.getByText(messages.Playground.outcomeDescriptions[outcome])).toBeInTheDocument();
  });

  it('RF-AI-12 renders the answer text and keeps an empty handoff answer out of the page', () => {
    const { rerender } = renderIn(
      'en',
      <AnswerCard result={buildPlaygroundResult({ answer: 'Use **bold** advice.' })} />,
    );

    expect(screen.getByText('bold').tagName).toBe('STRONG');

    rerender(
      <NextIntlClientProvider locale="en" messages={en}>
        <AnswerCard
          result={buildPlaygroundResult({
            outcome: 'handoff_requested',
            answer: '',
            handoff: true,
          })}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.queryByText('bold')).not.toBeInTheDocument();
    expect(screen.getByText(/^Human handoff is on/)).toBeInTheDocument();
  });

  it('RF-AI-08 renders a marker as a button only when a citation backs it', () => {
    renderIn('en', <AnswerCard result={buildPlaygroundResult({ answer: 'See [1] and [2].' })} />);

    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: /Source: handbook.txt/ })).toBeInTheDocument();
    expect(screen.getByText('[2]')).toBeInTheDocument();
  });

  it('RF-AI-08 renders consecutive markers as separate buttons', () => {
    const first = buildPlaygroundResult().citations;
    const second = {
      ordinal: 2,
      chunkId: 'chunk-2',
      documentId: 'doc-2',
      title: 'returns.txt',
      sourceUrl: null,
      snippet: 'Returns are accepted within thirty days.',
      score: 0.7,
    };
    renderIn(
      'en',
      <AnswerCard
        result={buildPlaygroundResult({
          answer: 'Ships fast.[1][2]',
          citations: [...first, second],
        })}
      />,
    );

    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(screen.getByRole('button', { name: /Source: handbook.txt/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Source: returns.txt/ })).toBeInTheDocument();
  });

  it('SEG-06 renders model text through the safe renderer', () => {
    const answer = '<img src=x onerror=alert(1)> and [x](javascript:alert(1))';
    renderIn('en', <AnswerCard result={buildPlaygroundResult({ answer })} />);

    expect(document.querySelector('img')).toBeNull();
    expect(document.querySelector('a')).toBeNull();
  });
});

describe('ChunksPanel', () => {
  it('RF-AI-12 formats scores and the threshold in the active locale', () => {
    const result = buildPlaygroundResult();
    renderIn('pt', <ChunksPanel chunks={result.chunks} threshold={result.threshold} />);

    expect(screen.getByText('Limiar de similaridade: 0,65')).toBeInTheDocument();
    expect(screen.getByText('Pontuação 0,82')).toBeInTheDocument();
    expect(screen.getByText('Acima do limiar')).toBeInTheDocument();
    expect(screen.getByText('Abaixo do limiar')).toBeInTheDocument();
  });

  it('RF-AI-12 says when no chunk was retrieved', () => {
    renderIn('en', <ChunksPanel chunks={[]} threshold={0.65} />);

    expect(screen.getByText('No chunks were retrieved for this question.')).toBeInTheDocument();
  });
});
