'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback, useId, useState } from 'react';
import { RequirePermission } from '@/components/session/require-permission';
import { type Membership, useCan, useCurrentOrg } from '@/components/session/session-context';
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

type SectionProps = Readonly<{ title: string; description?: string; children: ReactNode }>;

function Section({ title, description, children }: SectionProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="flex max-w-xl flex-col gap-3">
      <h2 id={titleId} className="text-lg font-semibold">
        {title}
      </h2>
      {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
      {children}
    </section>
  );
}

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
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex flex-col gap-8">
        <Section title={t('appearanceTitle')}>
          <AppearanceForm
            orgId={organization.id}
            settings={settings}
            canHideBadge={!freePlan}
            onDraftChange={changeAppearance}
          />
        </Section>
        <Section title={t('welcomeTitle')} description={t('welcomeHint')}>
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
        </Section>
        <Section title={t('installTitle')}>
          <InstallSection orgId={organization.id} publicKey={settings.publicKey} />
        </Section>
        <Section title={t('installationsTitle')} description={t('installationsHint')}>
          <InstallationsList installations={settings.installations} />
        </Section>
      </div>
      <div className="lg:sticky lg:top-6 lg:self-start">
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
      <section aria-labelledby="widget-settings-title" className="flex flex-col gap-6">
        <h1 id="widget-settings-title" className="text-xl font-semibold">
          {t('title')}
        </h1>
        {currentOrg ? <WidgetDetails organization={currentOrg.organization} /> : null}
      </section>
    </RequirePermission>
  );
}
