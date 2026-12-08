'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { secondaryButtonClassName } from '@/components/forms/button-styles';

type InviteNoticeProps = Readonly<{
  title: string;
  message: string;
}>;

export function InviteNotice({ title, message }: InviteNoticeProps) {
  const t = useTranslations('Invite');

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground text-sm">{message}</p>
      </header>
      <Link href="/app" className={secondaryButtonClassName}>
        {t('goToApp')}
      </Link>
    </div>
  );
}
