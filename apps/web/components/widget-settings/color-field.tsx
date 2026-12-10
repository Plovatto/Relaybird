'use client';

import { useFormatter, useTranslations } from 'next-intl';
import type { ChangeEvent, ComponentProps } from 'react';
import { LuTriangleAlert } from 'react-icons/lu';
import { Field, inputClassName } from '@/components/forms/field';
import { cn } from '@/lib/cn';
import { contrastRatio, isHexColor, WCAG_AA_NORMAL_TEXT, WHITE } from '@/lib/color/contrast';

const FALLBACK_COLOR = '#2563eb';
const RATIO_DIGITS = 2;
const RATIO_SCALE = 10 ** RATIO_DIGITS;

type ColorFieldProps = Readonly<{
  value: string;
  error?: string | undefined;
  onPick: (color: string) => void;
  inputProps: ComponentProps<'input'>;
}>;

export function ColorField({ value, error, onPick, inputProps }: ColorFieldProps) {
  const t = useTranslations('WidgetSettings');
  const format = useFormatter();
  const valid = isHexColor(value);
  const ratio = valid ? Math.floor(contrastRatio(value, WHITE) * RATIO_SCALE) / RATIO_SCALE : null;
  const low = ratio !== null && ratio < WCAG_AA_NORMAL_TEXT;
  const formatted =
    ratio === null
      ? ''
      : format.number(ratio, {
          minimumFractionDigits: RATIO_DIGITS,
          maximumFractionDigits: RATIO_DIGITS,
        });

  return (
    <div className="flex flex-col gap-2">
      <Field
        label={t('color')}
        hint={ratio === null ? undefined : t('contrast', { ratio: formatted })}
        error={error}
      >
        {(control) => (
          <div className="flex items-center gap-3">
            <input
              type="color"
              aria-label={t('colorPicker')}
              value={valid ? value.toLowerCase() : FALLBACK_COLOR}
              onChange={(event: ChangeEvent<HTMLInputElement>) => onPick(event.target.value)}
              className="border-border bg-background focus-visible:ring-ring size-11 shrink-0 cursor-pointer rounded-md border p-1 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
            />
            <input
              {...inputProps}
              {...control}
              type="text"
              maxLength={7}
              autoComplete="off"
              spellCheck={false}
              className={cn(inputClassName, 'font-mono')}
            />
          </div>
        )}
      </Field>
      {low ? (
        <p
          role="status"
          className="flex items-start gap-2 text-sm text-amber-800 dark:text-amber-300"
        >
          <LuTriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{t('contrastLow', { ratio: formatted, minimum: WCAG_AA_NORMAL_TEXT })}</span>
        </p>
      ) : null}
    </div>
  );
}
