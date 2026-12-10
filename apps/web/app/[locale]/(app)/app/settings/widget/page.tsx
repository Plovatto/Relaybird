import { setRequestLocale } from 'next-intl/server';
import { WidgetSettings } from '@/components/widget-settings/widget-settings';

export default async function WidgetSettingsPage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <WidgetSettings />;
}
