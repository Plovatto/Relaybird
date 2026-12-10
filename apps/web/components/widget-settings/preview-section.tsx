'use client';

import type { PreviewProps } from '@relaybird/embed/preview';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { SelectField } from '@/components/forms/select-field';
import { SettingsCard } from '@/components/settings/settings-card';
import { type Locale, routing } from '@/i18n/routing';
import { safeAccentColor, readableTextOn } from '@/lib/widget/color';
import type { AppearanceDraft } from './appearance-form';
import type { WelcomeDraft } from './welcome-form';
import { WidgetPreview } from './widget-preview';

type PreviewSectionProps = Readonly<{
  appearance: AppearanceDraft;
  welcome: WelcomeDraft;
  assistantName: string | undefined;
  organizationName: string;
  freePlan: boolean;
}>;

export function PreviewSection({
  appearance,
  welcome,
  assistantName,
  organizationName,
  freePlan,
}: PreviewSectionProps) {
  const t = useTranslations('WidgetSettings');
  const uiLocale = useLocale();
  const [locale, setLocale] = useState<Locale>(
    routing.locales.find((candidate) => candidate === uiLocale) ?? routing.defaultLocale,
  );

  const previewProps = useMemo<PreviewProps>(() => {
    const color = safeAccentColor(appearance.color.toLowerCase());
    const label = appearance.launcherLabel.trim();
    return {
      color,
      accentForeground: readableTextOn(color),
      position: appearance.position,
      launcherLabel: label === '' ? null : label,
      assistantName: assistantName ?? t('previewAssistantFallback'),
      organizationName,
      welcome,
      showBadge: freePlan || !appearance.hideBadge,
      locale,
    };
  }, [appearance, welcome, assistantName, organizationName, freePlan, locale, t]);

  return (
    <SettingsCard title={t('previewTitle')} description={t('previewDescription')}>
      <SelectField
        label={t('previewLocale')}
        value={locale}
        onChange={(event) => {
          const next = routing.locales.find((candidate) => candidate === event.target.value);
          if (next) {
            setLocale(next);
          }
        }}
      >
        {routing.locales.map((candidate) => (
          <option key={candidate} value={candidate}>
            {t(`locales.${candidate}`)}
          </option>
        ))}
      </SelectField>
      <WidgetPreview props={previewProps} />
    </SettingsCard>
  );
}
