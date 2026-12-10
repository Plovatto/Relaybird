'use client';

import type { PreviewProps } from '@relaybird/embed/preview';
import { useLocale, useTranslations } from 'next-intl';
import { useId, useMemo, useState } from 'react';
import { SelectField } from '@/components/forms/select-field';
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
  const selectId = useId();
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
    <section aria-labelledby={`${selectId}-title`} className="flex flex-col gap-3">
      <h2 id={`${selectId}-title`} className="text-lg font-semibold">
        {t('previewTitle')}
      </h2>
      <p className="text-muted-foreground text-sm">{t('previewDescription')}</p>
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
    </section>
  );
}
