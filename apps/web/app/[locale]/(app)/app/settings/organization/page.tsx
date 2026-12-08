import { setRequestLocale } from 'next-intl/server';
import { OrganizationSettings } from '@/components/organization/organization-settings';

export default async function OrganizationSettingsPage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <OrganizationSettings />;
}
