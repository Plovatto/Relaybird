'use client';

import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import type { IconType } from 'react-icons';
import { LuMonitor, LuMoon, LuSun } from 'react-icons/lu';
import { cn } from '@/lib/cn';

const options = ['light', 'dark', 'system'] as const;

const optionIcons: Record<(typeof options)[number], IconType> = {
  light: LuSun,
  dark: LuMoon,
  system: LuMonitor,
};

export type ThemeOption = (typeof options)[number];

const subscribe = () => () => {};

type ThemeSwitcherProps = Readonly<{
  hideLabel?: boolean;
  compact?: boolean;
  onSelect?: (theme: ThemeOption) => void;
}>;

export function ThemeSwitcher({
  hideLabel = false,
  compact = false,
  onSelect,
}: ThemeSwitcherProps) {
  const t = useTranslations('ThemeSwitcher');
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return (
    <fieldset className="flex flex-col items-center gap-2">
      <legend
        className={cn('text-muted-foreground mb-2 text-sm font-medium', hideLabel && 'sr-only')}
      >
        {t('label')}
      </legend>
      <div className="bg-muted inline-flex gap-1 rounded-lg p-1">
        {options.map((option) => {
          const checked = mounted && theme === option;
          const Icon = optionIcons[option];

          return (
            <label
              key={option}
              className={cn(
                'has-focus-visible:ring-ring inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors has-focus-visible:ring-2 md:min-h-0',
                compact && 'max-sm:min-w-11 max-sm:px-0',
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
                onChange={() => {
                  setTheme(option);
                  onSelect?.(option);
                }}
                className="sr-only"
              />
              {compact ? <Icon aria-hidden="true" className="size-4 shrink-0 sm:hidden" /> : null}
              <span className={cn(compact && 'max-sm:sr-only')}>{t(option)}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
