import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/states/empty-state';

export default async function AppHomePage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('AppHome');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('title')} />
      <EmptyState title={t('emptyTitle')} description={t('emptyDescription')} />
    </div>
  );
}
