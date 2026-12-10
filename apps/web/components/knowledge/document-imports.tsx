'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { LuFileSpreadsheet, LuLink } from 'react-icons/lu';
import { controlClassName } from '@/components/team/control-class-name';
import { ImportFaqCsvDialog } from './import-faq-csv-dialog';
import { ImportUrlDialog } from './import-url-dialog';

type ImportKind = 'url' | 'csv';

const buttonClassName = `${controlClassName} inline-flex flex-1 items-center justify-center gap-2 px-4 font-medium sm:flex-none`;

export function DocumentImports({ orgId }: Readonly<{ orgId: string }>) {
  const t = useTranslations('Knowledge.import');
  const [open, setOpen] = useState<ImportKind | undefined>(undefined);
  const close = () => setOpen(undefined);

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={() => setOpen('url')} className={buttonClassName}>
        <LuLink aria-hidden="true" className="size-4" />
        {t('openUrl')}
      </button>
      <button type="button" onClick={() => setOpen('csv')} className={buttonClassName}>
        <LuFileSpreadsheet aria-hidden="true" className="size-4" />
        {t('openCsv')}
      </button>
      {open === 'url' ? <ImportUrlDialog orgId={orgId} onClose={close} /> : null}
      {open === 'csv' ? <ImportFaqCsvDialog orgId={orgId} onClose={close} /> : null}
    </div>
  );
}
