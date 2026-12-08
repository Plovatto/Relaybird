import { useTranslations } from 'next-intl';
import { ThemeSwitcher } from '@/components/theme/theme-switcher';
import { Link } from '@/i18n/navigation';
import { LocaleSwitcher } from './locale-switcher';

export function SiteHeader() {
  const t = useTranslations('Brand');

  return (
    <header className="border-border bg-background border-b">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="focus-visible:ring-ring inline-flex min-h-11 items-center rounded-md text-lg font-semibold tracking-tight focus-visible:ring-2 focus-visible:outline-none"
        >
          {t('name')}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <LocaleSwitcher />
          <ThemeSwitcher hideLabel />
        </div>
      </div>
    </header>
  );
}
