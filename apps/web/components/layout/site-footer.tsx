import { useTranslations } from 'next-intl';

export function SiteFooter() {
  const t = useTranslations('Footer');

  return (
    <footer className="border-border text-muted-foreground border-t">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 text-sm sm:px-6">{t('copyright')}</div>
    </footer>
  );
}
