'use client';

import { useTranslations } from 'next-intl';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { PageHeader } from '@/components/layout/page-header';
import { Link } from '@/i18n/navigation';

type InviteNoticeProps = Readonly<{
  title: string;
  message: string;
}>;

export function InviteNotice({ title, message }: InviteNoticeProps) {
  const t = useTranslations('Invite');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader size="auth" title={title} description={message} />
      <Link href="/app" className={secondaryButtonClassName}>
        {t('goToApp')}
      </Link>
    </div>
  );
}
