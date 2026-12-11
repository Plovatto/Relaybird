'use client';

import { useTranslations } from 'next-intl';
import { CopyableValue } from '@/components/forms/copyable-value';

type InviteLinkProps = Readonly<{ url: string }>;

export function InviteLink({ url }: InviteLinkProps) {
  const t = useTranslations('Invites');

  return (
    <CopyableValue
      value={url}
      label={t('linkLabel')}
      hint={t('linkWarning')}
      description={t('linkDescription')}
      copyLabel={t('copy')}
      copiedLabel={t('copied')}
      copyFailedLabel={t('copyFailed')}
    />
  );
}
