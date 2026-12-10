'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { LuPlus, LuTrash2 } from 'react-icons/lu';
import { secondaryButtonClassName } from '@/components/forms/button-styles';
import { TextField } from '@/components/forms/text-field';
import { cn } from '@/lib/cn';
import { type AppearanceValues, WIDGET_LIMITS } from './appearance-schema';

type DomainsFieldProps = Readonly<{ form: UseFormReturn<AppearanceValues> }>;

export function DomainsField({ form }: DomainsFieldProps) {
  const t = useTranslations('WidgetSettings');
  const hintId = useId();
  const pendingFocus = useRef<number | null>(null);
  const domains = useWatch({ control: form.control, name: 'allowedDomains' });
  const { errors } = form.formState;
  const atLimit = domains.length >= WIDGET_LIMITS.maxDomains;

  useEffect(() => {
    if (pendingFocus.current !== null) {
      form.setFocus(`allowedDomains.${pendingFocus.current}`);
      pendingFocus.current = null;
    }
  }, [domains.length, form]);

  const add = () => {
    pendingFocus.current = domains.length;
    form.setValue('allowedDomains', [...domains, ''], { shouldDirty: true });
  };

  const remove = (index: number) => {
    form.clearErrors('allowedDomains');
    form.setValue(
      'allowedDomains',
      domains.filter((_, position) => position !== index),
      { shouldDirty: true },
    );
  };

  return (
    <fieldset aria-describedby={hintId} className="flex flex-col gap-3">
      <legend className="text-foreground mb-1.5 text-sm font-medium">{t('domains')}</legend>
      <p id={hintId} className="text-muted-foreground text-sm">
        {t('domainsHint', { max: WIDGET_LIMITS.maxDomains })}
      </p>
      {domains.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t('domainsEmpty')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {domains.map((_, index) => (
            <li key={`domain-${index}`} className="flex items-start gap-2">
              <TextField
                label={t('domainLabel', { number: index + 1 })}
                className="min-w-0 flex-1"
                autoComplete="off"
                spellCheck={false}
                {...form.register(`allowedDomains.${index}`)}
                error={errors.allowedDomains?.[index]?.message}
              />
              <button
                type="button"
                aria-label={t('domainRemove', { number: index + 1 })}
                onClick={() => remove(index)}
                className={cn(secondaryButtonClassName, 'mt-[1.625rem] shrink-0 px-3')}
              >
                <LuTrash2 aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button
          type="button"
          disabled={atLimit}
          onClick={add}
          className={cn(secondaryButtonClassName, 'gap-2 disabled:opacity-60 sm:self-start')}
        >
          <LuPlus aria-hidden="true" className="size-4" />
          {t('domainAdd')}
        </button>
        {atLimit ? (
          <p className="text-muted-foreground text-sm">
            {t('domainsLimit', { max: WIDGET_LIMITS.maxDomains })}
          </p>
        ) : null}
      </div>
    </fieldset>
  );
}
