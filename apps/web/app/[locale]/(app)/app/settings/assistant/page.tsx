import { setRequestLocale } from 'next-intl/server';
import { AssistantSettings } from '@/components/assistant/assistant-settings';

export default async function AssistantSettingsPage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <AssistantSettings />;
}
