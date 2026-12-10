'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useEffect, useId, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { FormError } from '@/components/forms/form-error';
import { SelectField } from '@/components/forms/select-field';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextField } from '@/components/forms/text-field';
import { useApiForm } from '@/components/forms/use-api-form';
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
  const badgeId = useId();
  const testModeId = useId();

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
      <div className="flex items-start gap-3 text-sm">
        <input
          id={testModeId}
          type="checkbox"
          aria-describedby={`${testModeId}-hint`}
          {...form.register('testMode')}
          className="accent-primary focus-visible:ring-ring mt-0.5 size-5 shrink-0 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        />
        <div>
          <label htmlFor={testModeId} className="text-foreground block font-medium">
            {t('testMode')}
          </label>
          <p id={`${testModeId}-hint`} className="text-muted-foreground">
            {t('testModeHint')}
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3 text-sm">
        <input
          id={badgeId}
          type="checkbox"
          aria-describedby={`${badgeId}-hint`}
          disabled={!canHideBadge}
          {...(canHideBadge ? form.register('hideBadge') : { checked: false })}
          className="accent-primary focus-visible:ring-ring mt-0.5 size-5 shrink-0 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
        />
        <div>
          <label htmlFor={badgeId} className="text-foreground block font-medium">
            {t('hideBadge')}
          </label>
          <p id={`${badgeId}-hint`} className="text-muted-foreground">
            {canHideBadge ? t('hideBadgeHint') : t('hideBadgeFree')}
          </p>
        </div>
      </div>
      <FormError error={submitError} />
      {saved ? (
        <p role="status" className="text-sm text-green-800 dark:text-green-300">
          {t('saved')}
        </p>
      ) : null}
      <SubmitButton pending={isSubmitting} className="sm:w-auto sm:self-start">
        {t('save')}
      </SubmitButton>
    </form>
  );
}
