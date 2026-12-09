'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { LuLink } from 'react-icons/lu';
import { controlClassName } from '@/components/team/control-class-name';
import { ImportUrlDialog } from './import-url-dialog';

type ImportKind = 'url';

export function DocumentImports({ orgId }: Readonly<{ orgId: string }>) {
  const t = useTranslations('Knowledge.import');
  const [open, setOpen] = useState<ImportKind | undefined>(undefined);
  const close = () => setOpen(undefined);

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => setOpen('url')}
        className={`${controlClassName} inline-flex items-center gap-2 px-4 font-medium`}
      >
        <LuLink aria-hidden="true" className="size-4" />
        {t('openUrl')}
      </button>
      {open === 'url' ? <ImportUrlDialog orgId={orgId} onClose={close} /> : null}
    </div>
  );
}
