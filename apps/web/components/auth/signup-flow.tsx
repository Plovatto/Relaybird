'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { RecoveryCodes } from '@/components/recovery-codes/recovery-codes';
import { Link, useRouter } from '@/i18n/navigation';
import { authLinkClass, primaryActionClass } from './auth-styles';
import { SignupForm } from './signup-form';
import { useSyncProfileLocale } from './use-sync-profile-locale';

const CONTINUE_PATH = '/app';

type SignupFlowProps = Readonly<{
  inviteNext?: string | undefined;
}>;

export function SignupFlow({ inviteNext }: SignupFlowProps) {
  const t = useTranslations('Auth');
  const router = useRouter();
  const syncProfileLocale = useSyncProfileLocale();
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [saved, setSaved] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [recoveryCodes]);

  async function continueToApp() {
    await syncProfileLocale();
    router.push(inviteNext ?? CONTINUE_PATH);
  }

  if (recoveryCodes) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader size="auth" titleRef={headingRef} title={t('recoveryTitle')} />
        <RecoveryCodes codes={recoveryCodes} saved={saved} onSavedChange={setSaved} />
        <button
          type="button"
          disabled={!saved}
          onClick={() => void continueToApp()}
          className={primaryActionClass}
        >
          {t('continue')}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        size="auth"
        titleRef={headingRef}
        title={t('signupTitle')}
        description={t('signupSubtitle')}
      />
      <SignupForm withOrganization={!inviteNext} onSignedUp={setRecoveryCodes} />
      <p className="text-muted-foreground text-center text-sm">
        {t('haveAccount')}{' '}
        <Link href="/login" className={authLinkClass}>
          {t('login')}
        </Link>
      </p>
    </div>
  );
}
