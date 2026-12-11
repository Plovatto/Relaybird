import type { WidgetLocale } from '@relaybird/loader/config';
import type { WidgetDictionary } from '../dictionary';
import { PoweredByBadge } from './powered-by-badge';

type WidgetFooterLinksProps = Readonly<{
  showBadge: boolean;
  dictionary: WidgetDictionary;
  locale: WidgetLocale;
  siteUrl?: string | undefined;
}>;

export function WidgetFooterLinks({
  showBadge,
  dictionary,
  locale,
  siteUrl,
}: WidgetFooterLinksProps) {
  return (
    <div className="rb-footer-links">
      {showBadge ? <PoweredByBadge label={dictionary.poweredBy} href={siteUrl} /> : null}
      <PoweredByBadge
        label={dictionary.privacyLink}
        href={siteUrl ? `${siteUrl}/${locale}/privacy` : undefined}
        newTabLabel={dictionary.newTab}
      />
    </div>
  );
}
