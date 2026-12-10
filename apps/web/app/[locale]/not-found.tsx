import { useTranslations } from 'next-intl';
import { primaryButtonClassName } from '@/components/forms/button-styles';
import { SiteHeader } from '@/components/layout/site-header';
import { MAIN_CONTENT_ID } from '@/components/layout/skip-link';
import { Link } from '@/i18n/navigation';

export default function LocaleNotFound() {
  const t = useTranslations('NotFound');

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="bg-muted/40 flex flex-1 items-center justify-center px-4 py-16 focus:outline-none"
      >
        <div className="flex w-full max-w-md flex-col items-center gap-3 text-center">
          <p aria-hidden="true" className="text-primary text-6xl font-semibold tracking-tight">
            404
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('title')}</h1>
          <p className="text-muted-foreground text-pretty">{t('description')}</p>
          <Link href="/app" className={`${primaryButtonClassName} mt-3`}>
            {t('back')}
          </Link>
        </div>
      </main>
    </div>
  );
}
