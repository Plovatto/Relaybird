'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { LuTriangleAlert } from 'react-icons/lu';
import { Link, useRouter } from '@/i18n/navigation';
import { authLinkClass, primaryActionClass } from './auth-styles';
import { RecoverForm, type RecoverResult } from './recover-form';
import { useSyncProfileLocale } from './use-sync-profile-locale';

const CONTINUE_PATH = '/app';
const NEW_CODES_PATH = '/app/account';
export const LOW_CODES_THRESHOLD = 2;

type RecoverFlowProps = Readonly<{
  next?: string | undefined;
}>;

export function RecoverFlow({ next }: RecoverFlowProps) {
  const t = useTranslations('Auth');
  const router = useRouter();
  const syncProfileLocale = useSyncProfileLocale();
  const [result, setResult] = useState<RecoverResult | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [result]);

  async function continueToApp(profileLocale: 'pt' | 'en') {
    await syncProfileLocale(profileLocale);
    router.push(next ?? CONTINUE_PATH);
  }

  if (result) {
    const low = result.remainingCodes <= LOW_CODES_THRESHOLD;
    return (
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl font-semibold tracking-tight focus:outline-none"
          >
            {t('recoveredTitle')}
          </h1>
          <p className="text-muted-foreground text-sm">{t('recoveredSubtitle')}</p>
        </header>
        <p role="status" className="text-foreground text-sm font-medium">
          {t('remainingCodes', { count: result.remainingCodes })}
        </p>
        {low ? (
          <div
            role="alert"
            className="border-border bg-muted flex items-start gap-2 rounded-md border p-3 text-sm text-amber-800 dark:text-amber-300"
          >
            <LuTriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <p>
              {t('lowCodesWarning')}{' '}
              <Link href={NEW_CODES_PATH} className={authLinkClass}>
                {t('generateNewCodes')}
              </Link>
            </p>
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => void continueToApp(result.locale)}
          className={primaryActionClass}
        >
          {t('continue')}
        </button>
      </div>
    );
  }

  const carryNext = next ? `?next=${encodeURIComponent(next)}` : '';

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight focus:outline-none"
        >
          {t('recoverTitle')}
        </h1>
        <p className="text-muted-foreground text-sm">{t('recoverSubtitle')}</p>
      </header>
      <RecoverForm onRecovered={setResult} />
      <p className="text-muted-foreground text-center text-sm">
        <Link href={`/login${carryNext}`} className={authLinkClass}>
          {t('backToLogin')}
        </Link>
      </p>
    </div>
  );
}
