'use client';

import { useTranslations } from 'next-intl';
import { FormError } from '@/components/forms/form-error';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { SubmitButton } from '@/components/forms/submit-button';
import { Skeleton } from '@/components/states/skeleton';
import { Link } from '@/i18n/navigation';

const primaryLinkClassName =
  'bg-primary text-primary-foreground focus-visible:ring-ring inline-flex min-h-11 w-full items-center justify-center rounded-md px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none';

type InviteActionsProps = Readonly<{
  token: string;
  email: string | undefined;
  checkingSession: boolean;
  accepting: boolean;
  error: unknown;
  onAccept: () => void;
}>;

export function InviteActions({
  token,
  email,
  checkingSession,
  accepting,
  error,
  onAccept,
}: InviteActionsProps) {
  const t = useTranslations('Invite');
  const tAuth = useTranslations('Auth');

  if (checkingSession) {
    return <Skeleton lines={2} />;
  }

  if (email !== undefined) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">{t('signedInAs', { email })}</p>
        <FormError error={error} />
        <SubmitButton pending={accepting} onClick={onAccept}>
          {t('accept')}
        </SubmitButton>
      </div>
    );
  }

  const next = encodeURIComponent(`/invite/${token}`);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">{t('signedOutHint')}</p>
      <Link href={`/login?next=${next}`} className={primaryLinkClassName}>
        {tAuth('login')}
      </Link>
      <Link href={`/signup?next=${next}`} className={secondaryButtonClassName}>
        {tAuth('signup')}
      </Link>
    </div>
  );
}
