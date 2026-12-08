import { getTranslations, setRequestLocale } from 'next-intl/server';

export default async function HomePage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('HomePage');

  return (
    <main>
      <h1>{t('heading')}</h1>
    </main>
  );
}
