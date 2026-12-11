import { getTranslations, setRequestLocale } from 'next-intl/server';
import { DeleteAccountSection } from '@/components/account/delete-account-section';
import { MyOrganizations } from '@/components/account/my-organizations';
import { PasswordSection } from '@/components/account/password-section';
import { ProfileSection } from '@/components/account/profile-section';
import { RecoveryCodesSection } from '@/components/account/recovery-codes-section';
import { SessionsSection } from '@/components/account/sessions-section';
import { HideForDemo } from '@/components/session/hide-for-demo';
import { SettingsPage } from '@/components/settings/settings-page';

export default async function AccountPage({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Account');

  return (
    <SettingsPage title={t('title')} description={t('description')}>
      <ProfileSection />
      <HideForDemo>
        <PasswordSection />
      </HideForDemo>
      <SessionsSection />
      <HideForDemo>
        <RecoveryCodesSection />
      </HideForDemo>
      <MyOrganizations />
      <HideForDemo>
        <DeleteAccountSection />
      </HideForDemo>
    </SettingsPage>
  );
}
