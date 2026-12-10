import { useTranslations } from 'next-intl';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { Link } from '@/i18n/navigation';
import { LocaleSwitcher } from './locale-switcher';

export function SiteHeader() {
  const t = useTranslations('Brand');

  return (
    <header className="border-border bg-background border-b">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:px-6 sm:py-3">
        <Link
          href="/"
          className="focus-visible:ring-ring inline-flex min-h-11 min-w-0 items-center gap-2 rounded-md text-lg font-semibold tracking-tight focus-visible:ring-2 focus-visible:outline-none"
        >
          <span
            aria-hidden="true"
            className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-md text-base"
          >
            {t('initial')}
          </span>
          <span className="truncate max-sm:sr-only">{t('name')}</span>
        </Link>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <LocaleSwitcher compact />
          <ThemeSwitcher hideLabel compact />
        </div>
      </div>
    </header>
  );
}
