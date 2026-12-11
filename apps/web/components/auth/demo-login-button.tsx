'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { LuLoaderCircle } from 'react-icons/lu';
import { FormError } from '@/components/forms/form-error';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { useRouter } from '@/i18n/navigation';
import { ApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';
import { unwrap } from '@/lib/api/unwrap';
import { cn } from '@/lib/cn';
import { useSyncProfileLocale } from './use-sync-profile-locale';

const DEMO_HOME_PATH = '/app/inbox';

export function DemoLoginButton() {
  const t = useTranslations('Demo');
  const router = useRouter();
  const syncProfileLocale = useSyncProfileLocale();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const onClick = async () => {
    setPending(true);
    setError(null);
    try {
      const { user } = unwrap(await apiClient.POST('/api/auth/demo'));
      await syncProfileLocale(user.locale);
      router.push(DEMO_HOME_PATH);
    } catch (caught) {
      setError(caught);
      setPending(false);
    }
  };

  const unavailable = error instanceof ApiError && error.code === 'NOT_FOUND';

  return (
    <div className="flex flex-col gap-4">
      <p
        aria-hidden="true"
        className="text-muted-foreground before:bg-border after:bg-border flex items-center gap-3 text-xs before:h-px before:flex-1 after:h-px after:flex-1"
      >
        {t('separator')}
      </p>
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        aria-busy={pending}
        className={cn(secondaryButtonClassName, 'w-full')}
      >
        {pending ? (
          <LuLoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
        ) : null}
        <span>{t('login')}</span>
      </button>
      <FormError error={error} message={unavailable ? t('unavailable') : undefined} />
    </div>
  );
}
