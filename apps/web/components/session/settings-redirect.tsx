'use client';

import { useEffect } from 'react';
import { Skeleton } from '@/components/states/skeleton';
import { useRouter } from '@/i18n/navigation';
import { useCan } from './session-context';

const ORGANIZATION_SETTINGS_PATH = '/app/settings/organization';
const HOME_PATH = '/app';

export function SettingsRedirect() {
  const router = useRouter();
  const canReadOrganization = useCan('org:read');

  useEffect(() => {
    router.replace(canReadOrganization ? ORGANIZATION_SETTINGS_PATH : HOME_PATH);
  }, [router, canReadOrganization]);

  return <Skeleton />;
}
