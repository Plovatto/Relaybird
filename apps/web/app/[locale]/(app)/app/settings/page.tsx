import { setRequestLocale } from 'next-intl/server';
import { SettingsRedirect } from '@/components/session/settings-redirect';

export default async function SettingsPage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <SettingsRedirect />;
}
