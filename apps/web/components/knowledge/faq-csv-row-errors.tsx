'use client';

import { useTranslations } from 'next-intl';
import { LuCircleAlert } from 'react-icons/lu';
import { formErrorClassName } from '@/components/forms/form-error';
import type { FaqCsvRowErrors } from '@/lib/api/faq-csv-errors';

export function FaqCsvRowErrorList({ rows, total }: FaqCsvRowErrors) {
  const t = useTranslations('Knowledge.import.csv');
  const hidden = total - rows.length;

  return (
    <div role="alert" className={formErrorClassName}>
      <LuCircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="flex flex-col gap-2">
        <p>{t('rowsTitle')}</p>
        <ul className="list-disc pl-5">
          {rows.map(({ row, column, reason }) => (
            <li key={`${row}-${column}-${reason}`}>
              {t('rowError', {
                row,
                column: t(`columns.${column}`),
                reason: t(`reasons.${reason}`),
              })}
            </li>
          ))}
        </ul>
        {hidden > 0 ? <p>{t('moreRows', { count: hidden })}</p> : null}
      </div>
    </div>
  );
}
