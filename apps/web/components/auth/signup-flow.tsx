'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { RecoveryCodes } from '@/components/recovery-codes/recovery-codes';
import { Link, useRouter } from '@/i18n/navigation';
import { SignupForm } from './signup-form';

const CONTINUE_PATH = '/app';

type SignupFlowProps = Readonly<{
  inviteNext?: string | undefined;
}>;

export function SignupFlow({ inviteNext }: SignupFlowProps) {
  const t = useTranslations('Auth');
  const router = useRouter();
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [saved, setSaved] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [recoveryCodes]);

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
          onClick={() => router.push(inviteNext ?? CONTINUE_PATH)}
          className="bg-primary text-primary-foreground focus-visible:ring-ring inline-flex min-h-11 w-full items-center justify-center rounded-md px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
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
        <Link
          href="/login"
          className="text-foreground focus-visible:ring-ring rounded-sm font-medium underline underline-offset-4 focus-visible:ring-2 focus-visible:outline-none"
        >
          {t('login')}
        </Link>
      </p>
    </div>
  );
}
