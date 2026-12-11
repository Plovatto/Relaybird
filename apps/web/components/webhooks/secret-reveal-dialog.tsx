'use client';

import { useTranslations } from 'next-intl';
import { Dialog } from '@/components/dialog/dialog';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { CopyableValue } from '@/components/forms/copyable-value';
import { VERIFICATION_SNIPPET } from './verification-snippet';

type SecretRevealDialogProps = Readonly<{
  title: string;
  secret: string;
  onClose: () => void;
}>;

export function SecretRevealDialog({ title, secret, onClose }: SecretRevealDialogProps) {
  const t = useTranslations('Webhooks.secret');

  return (
    <Dialog title={title} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <CopyableValue
          value={secret}
          label={t('label')}
          hint={t('warning')}
          description={t('description')}
          copyLabel={t('copy')}
          copiedLabel={t('copied')}
          copyFailedLabel={t('copyFailed')}
        />
        <section aria-labelledby="webhook-verify-title" className="flex flex-col gap-2">
          <h3 id="webhook-verify-title" className="text-sm font-medium">
            {t('verifyTitle')}
          </h3>
          <p className="text-muted-foreground text-sm">{t('verifyDescription')}</p>
          <pre
            tabIndex={0}
            className="bg-muted focus-visible:ring-ring overflow-x-auto rounded-md p-3 text-xs focus-visible:ring-2 focus-visible:outline-none"
          >
            <code>{VERIFICATION_SNIPPET}</code>
          </pre>
        </section>
        <button
          type="button"
          data-autofocus
          onClick={onClose}
          className={secondaryButtonClassName}
        >
          {t('done')}
        </button>
      </div>
    </Dialog>
  );
}
