import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LoginForm } from '@/components/auth/login-form';
import { DemoWidget } from '@/components/landing/demo-widget';
import { safeNext } from '@/lib/navigation/safe-next';

type LoginPageProps = Readonly<{
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string | string[] }>;
}>;

export async function generateMetadata({ params }: LoginPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Auth' });
  return { title: t('loginTitle') };
}

export default async function LoginPage({ params, searchParams }: LoginPageProps) {
  const [{ locale }, { next }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Auth' });

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t('loginTitle')}</h1>
        <p className="text-muted-foreground text-sm">{t('loginSubtitle')}</p>
      </header>
      <LoginForm next={safeNext(typeof next === 'string' ? next : undefined)} />
      {await DemoWidget()}
    </div>
  );
}
