import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { footerGroups } from '@/lib/site-links';

const footerLinkClassName =
  'hover:text-foreground focus-visible:ring-ring inline-flex min-h-6 items-center rounded-sm underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none';

export function SiteFooter() {
  const t = useTranslations('Footer');

  return (
    <footer className="border-border text-muted-foreground border-t">
      <nav
        aria-label={t('label')}
        className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 text-sm sm:grid-cols-3 sm:px-6"
      >
        {footerGroups.map((group) => (
          <section key={group.key}>
            <h2 className="text-foreground mb-3 font-semibold">{t(`groups.${group.key}`)}</h2>
            <ul className="flex flex-col gap-2">
              {group.links.map((link) => (
                <li key={link.key}>
                  {link.external ? (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={footerLinkClassName}
                    >
                      {t(`links.${link.key}`)}
                    </a>
                  ) : (
                    <Link href={link.href} className={footerLinkClassName}>
                      {t(`links.${link.key}`)}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      <div className="border-border border-t">
        <p className="mx-auto w-full max-w-6xl px-4 py-4 text-sm sm:px-6">{t('copyright')}</p>
      </div>
    </footer>
  );
}
