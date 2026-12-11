import { setRequestLocale } from 'next-intl/server';
import { WebhooksPage } from '@/components/webhooks/webhooks-page';

export default async function WebhooksSettingsPage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <WebhooksPage />;
}
