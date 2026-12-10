import { getTranslations, setRequestLocale } from 'next-intl/server';
import { DemoWidget } from '@/components/landing/demo-widget';

export default async function HomePage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('HomePage');

  return (
    <>
      <section className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-4 py-20 text-center sm:px-6 sm:py-28">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{t('heading')}</h1>
        <p className="text-muted-foreground max-w-prose text-lg text-pretty">{t('tagline')}</p>
      </section>
      {await DemoWidget()}
    </>
  );
}
