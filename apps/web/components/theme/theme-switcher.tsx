'use client';

import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { cn } from '@/lib/cn';

const options = ['light', 'dark', 'system'] as const;

const subscribe = () => () => {};

export function ThemeSwitcher() {
  const t = useTranslations('ThemeSwitcher');
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return (
    <fieldset className="flex flex-col items-center gap-2">
      <legend className="text-muted-foreground mb-2 text-sm font-medium">{t('label')}</legend>
      <div className="bg-muted inline-flex gap-1 rounded-lg p-1">
        {options.map((option) => {
          const checked = mounted && theme === option;

          return (
            <label
              key={option}
              className={cn(
                'has-focus-visible:ring-ring cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors has-focus-visible:ring-2',
                checked
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <input
                type="radio"
                name="theme"
                value={option}
                checked={checked}
                onChange={() => setTheme(option)}
                className="sr-only"
              />
              {t(option)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
