import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SignupFlow } from '@/components/auth/signup-flow';
import { getInviteNext } from '@/lib/navigation/invite-next';

type SignupPageProps = Readonly<{
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string | string[] }>;
}>;

export async function generateMetadata({ params }: SignupPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Auth' });
  return { title: t('signupTitle') };
}

export default async function SignupPage({ params, searchParams }: SignupPageProps) {
  const [{ locale }, { next }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  return <SignupFlow inviteNext={getInviteNext(typeof next === 'string' ? next : undefined)} />;
}
