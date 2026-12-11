import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LoginForm } from '@/components/auth/login-form';
import { DemoWidget } from '@/components/landing/demo-widget';
import { PageHeader } from '@/components/layout/page-header';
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
      <PageHeader size="auth" title={t('loginTitle')} description={t('loginSubtitle')} />
      <LoginForm
        next={safeNext(typeof next === 'string' ? next : undefined)}
        demo={Boolean(process.env.NEXT_PUBLIC_DEMO_PUBLIC_KEY)}
      />
      {await DemoWidget()}
    </div>
  );
}
