'use client';

import { useTranslations } from 'next-intl';
import { FormError } from '@/components/forms/form-error';
import { type DocumentDetail, useUpdateDocument } from '@/lib/api/documents';
import { cn } from '@/lib/cn';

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
        <button
          type="button"
          role="switch"
          aria-checked={document.isActive}
          aria-labelledby="document-active-label"
          aria-describedby="document-active-description"
          disabled={isPending}
          onClick={() => mutate({ isActive: !document.isActive })}
          className="focus-visible:ring-ring inline-flex min-h-11 shrink-0 items-center rounded-full focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
        >
          <span
            aria-hidden="true"
            className={cn(
              'inline-flex h-6 w-11 items-center rounded-full px-0.5 transition-colors',
              document.isActive ? 'bg-primary' : 'bg-border',
            )}
          >
            <span
              className={cn(
                'bg-background size-5 rounded-full shadow transition-transform motion-reduce:transition-none',
                document.isActive ? 'translate-x-5' : 'translate-x-0',
              )}
            />
          </span>
        </button>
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
