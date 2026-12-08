import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { RecoverFlow } from '@/components/auth/recover-flow';
import { safeNext } from '@/lib/navigation/safe-next';

type RecoverPageProps = Readonly<{
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string | string[] }>;
}>;

export async function generateMetadata({ params }: RecoverPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Auth' });
  return { title: t('recoverTitle') };
}

export default async function RecoverPage({ params, searchParams }: RecoverPageProps) {
  const [{ locale }, { next }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  return <RecoverFlow next={safeNext(typeof next === 'string' ? next : undefined)} />;
}
