'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { LuCheck, LuClipboardCopy } from 'react-icons/lu';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { cn } from '@/lib/cn';
import { useCopyToClipboard } from '@/lib/use-copy-to-clipboard';

const QUESTION_GROUPS = [
  { key: 'answerable', questions: ['q1', 'q2', 'q3'] },
  { key: 'outOfScope', questions: ['q1', 'q2'] },
  { key: 'manipulation', questions: ['q1', 'q2'] },
] as const;

export function QuestionScript() {
  const t = useTranslations('Demo');
  const { status, copy } = useCopyToClipboard();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const onCopy = (id: string, text: string) => {
    setCopiedId(id);
    void copy(text);
  };

  return (
    <section aria-labelledby="demo-script-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="demo-script-title" className="text-lg font-semibold tracking-tight">
          {t('scriptTitle')}
        </h2>
        <p className="text-muted-foreground text-sm">{t('scriptIntro')}</p>
      </div>
      <p role="status" className="text-muted-foreground min-h-5 text-sm">
        {status === 'copied' ? t('copied') : status === 'failed' ? t('copyFailed') : ''}
      </p>
      {QUESTION_GROUPS.map((group) => (
        <div
          key={group.key}
          className="border-border bg-card flex flex-col gap-3 rounded-lg border p-4"
        >
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-medium">{t(`groups.${group.key}.title`)}</h3>
            <p className="text-muted-foreground text-sm">{t(`groups.${group.key}.expectation`)}</p>
          </div>
          <ul className="flex flex-col gap-3">
            {group.questions.map((question) => {
              const id = `${group.key}.${question}`;
              const text = t(`groups.${group.key}.questions.${question}`);
              return (
                <li
                  key={id}
                  className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                >
                  <p className="min-w-0 text-sm text-pretty">{text}</p>
                  <button
                    type="button"
                    onClick={() => onCopy(id, text)}
                    aria-label={t('copyQuestion', { question: text })}
                    className={cn(secondaryButtonClassName, 'shrink-0')}
                  >
                    {status === 'copied' && copiedId === id ? (
                      <LuCheck aria-hidden="true" className="size-4" />
                    ) : (
                      <LuClipboardCopy aria-hidden="true" className="size-4" />
                    )}
                    <span>{t('copy')}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
