'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';
import { RequirePermission } from '@/components/session/require-permission';
import { type Membership, useCan, useCurrentOrg } from '@/components/session/session-context';
import { SettingsCard } from '@/components/settings/settings-card';
import { SettingsPage } from '@/components/settings/settings-page';
import { ErrorState } from '@/components/states/error-state';
import { Skeleton } from '@/components/states/skeleton';
import { useAssistantSettings } from '@/lib/api/assistant';
import { useApiErrorMessage } from '@/lib/api/use-api-error-message';
import { type WidgetSettings as WidgetSettingsData, useWidgetSettings } from '@/lib/api/widget';
import { isHexColor } from '@/lib/color/contrast';
import { type AppearanceDraft, AppearanceForm } from './appearance-form';
import { InstallationsList } from './installations-list';
import { InstallSection } from './install-section';
import { PreviewSection } from './preview-section';
import { type WelcomeDraft, WelcomeForm } from './welcome-form';

const NO_WELCOME: WelcomeDraft = { pt: '', en: '' };

type WorkspaceProps = Readonly<{
  organization: Membership['organization'];
  settings: WidgetSettingsData;
}>;

function WidgetWorkspace({ organization, settings }: WorkspaceProps) {
  const t = useTranslations('WidgetSettings');
  const getMessage = useApiErrorMessage();
  const canWriteAssistant = useCan('assistant:write');
  const assistant = useAssistantSettings(organization.id);
  const freePlan = organization.plan === 'free';
  const [appearance, setAppearance] = useState<AppearanceDraft>({
    color: settings.color,
    position: settings.position,
    launcherLabel: settings.launcherLabel ?? '',
    hideBadge: !freePlan && settings.hideBadge,
  });
  const [welcomeDraft, setWelcomeDraft] = useState<WelcomeDraft | undefined>(undefined);

  const changeAppearance = useCallback((next: AppearanceDraft) => {
    setAppearance((previous) => ({
      ...next,
      color: isHexColor(next.color) ? next.color.toLowerCase() : previous.color,
    }));
  }, []);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <SettingsCard title={t('appearanceTitle')}>
          <AppearanceForm
            orgId={organization.id}
            settings={settings}
            canHideBadge={!freePlan}
            onDraftChange={changeAppearance}
          />
        </SettingsCard>
        <SettingsCard title={t('welcomeTitle')} description={t('welcomeHint')}>
          {assistant.data ? (
            <WelcomeForm
              orgId={organization.id}
              assistant={assistant.data}
              canWrite={canWriteAssistant}
              onDraftChange={setWelcomeDraft}
            />
          ) : assistant.error ? (
            <ErrorState
              message={getMessage(assistant.error)}
              onRetry={() => void assistant.refetch()}
            />
          ) : (
            <Skeleton lines={2} />
          )}
        </SettingsCard>
        <SettingsCard title={t('installTitle')}>
          <InstallSection orgId={organization.id} publicKey={settings.publicKey} />
        </SettingsCard>
        <SettingsCard title={t('installationsTitle')} description={t('installationsHint')}>
          <InstallationsList installations={settings.installations} />
        </SettingsCard>
      </div>
      <div className="min-w-0 xl:sticky xl:top-6 xl:self-start">
        <PreviewSection
          appearance={appearance}
          welcome={welcomeDraft ?? assistant.data?.welcome ?? NO_WELCOME}
          assistantName={assistant.data?.name}
          organizationName={organization.name}
          freePlan={freePlan}
        />
      </div>
    </div>
  );
}

function WidgetDetails({ organization }: Readonly<{ organization: Membership['organization'] }>) {
  const getMessage = useApiErrorMessage();
  const { data, error, refetch } = useWidgetSettings(organization.id);

  if (data) {
    return <WidgetWorkspace key={organization.id} organization={organization} settings={data} />;
  }
  if (error) {
    return <ErrorState message={getMessage(error)} onRetry={() => void refetch()} />;
  }
  return <Skeleton />;
}

export function WidgetSettings() {
  const t = useTranslations('WidgetSettings');
  const currentOrg = useCurrentOrg();

  return (
    <RequirePermission permission="widget:write">
      <SettingsPage title={t('title')} description={t('description')} width="wide">
        {currentOrg ? <WidgetDetails organization={currentOrg.organization} /> : null}
      </SettingsPage>
    </RequirePermission>
  );
}
