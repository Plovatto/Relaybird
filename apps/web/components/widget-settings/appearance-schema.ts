'use client';

import { MAX_ALLOWED_DOMAINS, MAX_LABEL_LENGTH } from '@relaybird/loader/config';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { z } from 'zod';
import { useFieldRules } from '@/components/forms/use-field-rules';
import type { WidgetSettings, WidgetSettingsBody } from '@/lib/api/widget';
import { isHexColor } from '@/lib/color/contrast';
import { parseDomainEntry } from '@/lib/widget/domain-entries';

export const WIDGET_POSITIONS = ['right', 'left'] as const;

export const WIDGET_LIMITS = {
  maxDomains: MAX_ALLOWED_DOMAINS,
  maxLabelLength: MAX_LABEL_LENGTH,
} as const;

export type AppearanceValues = {
  color: string;
  position: (typeof WIDGET_POSITIONS)[number];
  launcherLabel: string;
  allowedDomains: string[];
  testMode: boolean;
  hideBadge: boolean;
};

export function toAppearanceValues(
  settings: WidgetSettings,
  canHideBadge: boolean,
): AppearanceValues {
  return {
    color: settings.color,
    position: settings.position,
    launcherLabel: settings.launcherLabel ?? '',
    allowedDomains: settings.allowedDomains,
    testMode: settings.testMode,
    hideBadge: canHideBadge && settings.hideBadge,
  };
}

export function toWidgetBody(values: AppearanceValues, canHideBadge: boolean): WidgetSettingsBody {
  const label = values.launcherLabel.trim();
  return {
    color: values.color.toLowerCase(),
    position: values.position,
    launcherLabel: label === '' ? null : label,
    allowedDomains: values.allowedDomains.map((entry) => entry.trim()),
    testMode: values.testMode,
    hideBadge: canHideBadge && values.hideBadge,
  };
}

export function useAppearanceSchema() {
  const t = useTranslations('WidgetSettings');
  const rules = useFieldRules();

  return useMemo(
    () =>
      z
        .object({
          color: z.string().trim().refine(isHexColor, t('colorInvalid')),
          position: z.enum(WIDGET_POSITIONS),
          launcherLabel: rules.optionalText(WIDGET_LIMITS.maxLabelLength),
          allowedDomains: z.array(z.string()).max(WIDGET_LIMITS.maxDomains),
          testMode: z.boolean(),
          hideBadge: z.boolean(),
        })
        .superRefine((values, context) => {
          values.allowedDomains.forEach((entry, index) => {
            const result = parseDomainEntry(entry, values.testMode);
            if (!result.valid) {
              context.addIssue({
                code: 'custom',
                message: t(`domainProblems.${result.problem}`),
                path: ['allowedDomains', index],
              });
            }
          });
        }),
    [rules, t],
  );
}
