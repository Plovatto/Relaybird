import { setRequestLocale } from 'next-intl/server';
import { TeamPage } from '@/components/team/team-page';

export default async function TeamSettingsPage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <TeamPage />;
}
