'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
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
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight focus:outline-none"
        >
          {t('recoveryTitle')}
        </h1>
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
      <header className="flex flex-col gap-1">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight focus:outline-none"
        >
          {t('signupTitle')}
        </h1>
        <p className="text-muted-foreground text-sm">{t('signupSubtitle')}</p>
      </header>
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
