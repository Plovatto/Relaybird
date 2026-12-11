'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { LuLoaderCircle } from 'react-icons/lu';
import { useSyncProfileLocale } from '@/components/auth/use-sync-profile-locale';
import { primaryButtonClassName } from '@/components/forms/button-styles';
import { FormError } from '@/components/forms/form-error';
import { useRouter } from '@/i18n/navigation';
import { ApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';
import { unwrap } from '@/lib/api/unwrap';

const DEMO_HOME_PATH = '/app/inbox';

export function DemoAgentEntry() {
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
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        aria-busy={pending}
        className={primaryButtonClassName}
      >
        {pending ? (
          <LuLoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
        ) : null}
        <span>{t('enterAsAgent')}</span>
      </button>
      <FormError error={error} message={unavailable ? t('unavailable') : undefined} />
    </div>
  );
}
