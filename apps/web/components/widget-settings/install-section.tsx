'use client';

import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { LuCheck, LuClipboardCopy, LuKeyRound } from 'react-icons/lu';
import { ConfirmDialog } from '@/components/dialog/confirm-dialog';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { useRotateWidgetKey } from '@/lib/api/widget';
import { cn } from '@/lib/cn';
import { useCopyToClipboard } from '@/lib/use-copy-to-clipboard';
import { buildInstallSnippet, resolveSiteUrl } from '@/lib/widget/snippet';

type InstallSectionProps = Readonly<{ orgId: string; publicKey: string }>;

export function InstallSection({ orgId, publicKey }: InstallSectionProps) {
  const t = useTranslations('WidgetSettings');
  const rotate = useRotateWidgetKey(orgId);
  const { status, copy } = useCopyToClipboard();
  const [confirming, setConfirming] = useState(false);
  const [rotated, setRotated] = useState(false);
  const snippetId = useId();
  const siteUrl = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL, window.location.origin);
  const snippet = buildInstallSnippet(siteUrl, publicKey);

  return (
    <div className="flex flex-col gap-4">
      <p id={`${snippetId}-hint`} className="text-muted-foreground text-sm">
        {t('snippetHint')}
      </p>
      <pre
        role="group"
        tabIndex={0}
        aria-label={t('snippetLabel')}
        aria-describedby={`${snippetId}-hint`}
        className="border-border bg-muted focus-visible:ring-ring overflow-x-auto rounded-md border p-3 font-mono text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <code>{snippet}</code>
      </pre>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => void copy(snippet)}
          className={cn(secondaryButtonClassName, 'gap-2')}
        >
          {status === 'copied' ? (
            <LuCheck aria-hidden="true" className="size-4" />
          ) : (
            <LuClipboardCopy aria-hidden="true" className="size-4" />
          )}
          <span>{t('copy')}</span>
        </button>
        <p role="status" className="text-muted-foreground min-h-5 text-sm">
          {status === 'copied' ? t('copied') : status === 'failed' ? t('copyFailed') : ''}
        </p>
      </div>
      <div className="border-border flex flex-col gap-2 border-t pt-4">
        <h3 className="text-sm font-medium">{t('keyTitle')}</h3>
        <p className="text-muted-foreground text-sm">{t('keyHint')}</p>
        <p className="text-sm">
          <span className="text-muted-foreground">{t('keyLabel')} </span>
          <code className="font-mono break-all">{publicKey}</code>
        </p>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className={cn(secondaryButtonClassName, 'gap-2 sm:self-start')}
        >
          <LuKeyRound aria-hidden="true" className="size-4" />
          {t('rotate')}
        </button>
        {rotated ? (
          <p role="status" className="text-sm text-green-800 dark:text-green-300">
            {t('rotated')}
          </p>
        ) : null}
      </div>
      {confirming ? (
        <ConfirmDialog
          title={t('rotateTitle')}
          description={t('rotateDescription')}
          confirmLabel={t('rotateConfirm')}
          destructive
          onConfirm={async () => {
            await rotate.mutateAsync();
            setRotated(true);
          }}
          onClose={() => setConfirming(false)}
        />
      ) : null}
    </div>
  );
}
