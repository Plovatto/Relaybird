import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';

export default async function HomePage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('HomePage');

  return (
    <main className="bg-background text-foreground flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-4xl font-semibold tracking-tight">{t('heading')}</h1>
      <ThemeSwitcher />
    </main>
  );
}
