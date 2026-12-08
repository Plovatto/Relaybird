import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { InvitePage } from '@/components/invite/invite-page';

type InviteRouteProps = Readonly<{
  params: Promise<{ locale: string; token: string }>;
}>;

export async function generateMetadata({ params }: InviteRouteProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Invite' });
  return { title: t('metaTitle'), robots: { index: false, follow: false } };
}

export default async function InviteRoute({ params }: InviteRouteProps) {
  const { locale, token } = await params;
  setRequestLocale(locale);

  return <InvitePage token={token} />;
}
