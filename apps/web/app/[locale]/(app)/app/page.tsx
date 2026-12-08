import { getTranslations, setRequestLocale } from 'next-intl/server';
import { EmptyState } from '@/components/states/empty-state';

export default async function AppHomePage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('AppHome');

  return <EmptyState title={t('emptyTitle')} description={t('emptyDescription')} />;
}
