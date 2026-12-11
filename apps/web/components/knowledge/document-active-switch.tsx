'use client';

import { useTranslations } from 'next-intl';
import { FormError } from '@/components/forms/form-error';
import { ToggleSwitch } from '@/components/forms/toggle-switch';
import { type DocumentDetail, useUpdateDocument } from '@/lib/api/documents';

type DocumentActiveSwitchProps = Readonly<{
  orgId: string;
  document: DocumentDetail;
}>;

export function DocumentActiveSwitch({ orgId, document }: DocumentActiveSwitchProps) {
  const t = useTranslations('DocumentDetail');
  const { mutate, isPending, error } = useUpdateDocument(orgId, document.id);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-3">
        <ToggleSwitch
          checked={document.isActive}
          disabled={isPending}
          labelledBy="document-active-label"
          describedBy="document-active-description"
          onToggle={() => mutate({ isActive: !document.isActive })}
        />
        <div className="flex flex-col pt-2.5">
          <span id="document-active-label" className="text-sm font-medium">
            {t('activeLabel')}
          </span>
          <span id="document-active-description" className="text-muted-foreground text-xs">
            {t('activeDescription')}
          </span>
        </div>
      </div>
      <FormError error={error} />
    </div>
  );
}
