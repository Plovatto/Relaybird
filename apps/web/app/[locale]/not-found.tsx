import { useTranslations } from 'next-intl';
import { authLinkClass } from '@/components/auth/auth-styles';
import { MAIN_CONTENT_ID } from '@/components/layout/skip-link';
import { Link } from '@/i18n/navigation';

export default function LocaleNotFound() {
  const t = useTranslations('NotFound');

  return (
    <main
      id={MAIN_CONTENT_ID}
      tabIndex={-1}
      className="mx-auto flex w-full max-w-md flex-col items-center gap-4 px-4 py-24 text-center focus:outline-none"
    >
      <h1 className="text-3xl font-semibold tracking-tight">{t('title')}</h1>
      <p className="text-muted-foreground text-pretty">{t('description')}</p>
      <Link href="/app" className={authLinkClass}>
        {t('back')}
      </Link>
    </main>
  );
}
