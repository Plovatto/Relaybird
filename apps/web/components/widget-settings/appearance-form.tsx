'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { SelectField } from '@/components/forms/select-field';
import { TextField } from '@/components/forms/text-field';
import { useApiForm } from '@/components/forms/use-api-form';
import { CheckboxField } from '@/components/settings/checkbox-field';
import { FormFooter } from '@/components/settings/form-actions';
import { type WidgetSettings, useSaveWidgetSettings } from '@/lib/api/widget';
import {
  type AppearanceValues,
  toAppearanceValues,
  toWidgetBody,
  useAppearanceSchema,
  WIDGET_LIMITS,
  WIDGET_POSITIONS,
} from './appearance-schema';
import { ColorField } from './color-field';
import { DomainsField } from './domains-field';

export type AppearanceDraft = Readonly<{
  color: string;
  position: AppearanceValues['position'];
  launcherLabel: string;
  hideBadge: boolean;
}>;

type AppearanceFormProps = Readonly<{
  orgId: string;
  settings: WidgetSettings;
  canHideBadge: boolean;
  onDraftChange: (draft: AppearanceDraft) => void;
}>;

export function AppearanceForm({
  orgId,
  settings,
  canHideBadge,
  onDraftChange,
}: AppearanceFormProps) {
  const t = useTranslations('WidgetSettings');
  const format = useFormatter();
  const schema = useAppearanceSchema();
  const save = useSaveWidgetSettings(orgId);
  const [saved, setSaved] = useState(false);

  const { form, submit, submitError } = useApiForm(schema, {
    defaultValues: toAppearanceValues(settings, canHideBadge),
  });
  const { errors, isSubmitting } = form.formState;
  const values = useWatch({ control: form.control });
  const {
    color = '',
    position = settings.position,
    launcherLabel = '',
    hideBadge = false,
  } = values;

  useEffect(() => {
    onDraftChange({ color, position, launcherLabel, hideBadge: canHideBadge && hideBadge });
  }, [color, position, launcherLabel, hideBadge, canHideBadge, onDraftChange]);

  const onSubmit = submit(async (input) => {
    setSaved(false);
    const updated = await save.mutateAsync(toWidgetBody(input, canHideBadge));
    form.reset(toAppearanceValues(updated, canHideBadge));
    setSaved(true);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <ColorField
        value={color}
        error={errors.color?.message}
        onPick={(picked) =>
          form.setValue('color', picked, { shouldDirty: true, shouldValidate: true })
        }
        inputProps={form.register('color')}
      />
      <SelectField
        label={t('position')}
        {...form.register('position')}
        error={errors.position?.message}
      >
        {WIDGET_POSITIONS.map((side) => (
          <option key={side} value={side}>
            {t(`positions.${side}`)}
          </option>
        ))}
      </SelectField>
      <TextField
        label={t('launcherLabel')}
        hint={t('launcherLabelHint', {
          count: format.number(launcherLabel.trim().length),
          max: format.number(WIDGET_LIMITS.maxLabelLength),
        })}
        autoComplete="off"
        {...form.register('launcherLabel')}
        error={errors.launcherLabel?.message}
      />
      <DomainsField form={form} />
      <CheckboxField
        label={t('testMode')}
        hint={t('testModeHint')}
        {...form.register('testMode')}
      />
      <CheckboxField
        label={t('hideBadge')}
        hint={canHideBadge ? t('hideBadgeHint') : t('hideBadgeFree')}
        disabled={!canHideBadge}
        {...(canHideBadge ? form.register('hideBadge') : { checked: false })}
      />
      <FormFooter
        error={submitError}
        pending={isSubmitting}
        submitLabel={t('save')}
        savedLabel={t('saved')}
        saved={saved}
      />
    </form>
  );
}
