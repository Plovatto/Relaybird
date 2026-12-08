import { useTranslations } from 'next-intl';

export const MAIN_CONTENT_ID = 'main-content';

export function SkipLink() {
  const t = useTranslations('Layout');

  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      className="bg-primary text-primary-foreground focus-visible:ring-ring sr-only rounded-md px-4 py-3 text-sm font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      {t('skipToContent')}
    </a>
  );
}
