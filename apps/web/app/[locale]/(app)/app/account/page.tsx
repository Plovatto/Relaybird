import { getTranslations, setRequestLocale } from 'next-intl/server';
import { DeleteAccountSection } from '@/components/account/delete-account-section';
import { MyOrganizations } from '@/components/account/my-organizations';
import { PasswordSection } from '@/components/account/password-section';
import { ProfileSection } from '@/components/account/profile-section';
import { RecoveryCodesSection } from '@/components/account/recovery-codes-section';
import { SessionsSection } from '@/components/account/sessions-section';

export default async function AccountPage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Account');

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      <ProfileSection />
      <PasswordSection />
      <SessionsSection />
      <RecoveryCodesSection />
      <MyOrganizations />
      <DeleteAccountSection />
    </div>
  );
}
