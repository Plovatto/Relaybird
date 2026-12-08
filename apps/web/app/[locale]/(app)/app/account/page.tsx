import { setRequestLocale } from 'next-intl/server';
import { MyOrganizations } from '@/components/account/my-organizations';

export default async function AccountPage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <MyOrganizations />;
}
