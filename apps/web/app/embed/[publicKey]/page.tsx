import type { Metadata } from 'next';
import { EmbedChat } from '@/components/widget/embed-chat';
import { UnavailablePanel } from '@/components/widget/unavailable-panel';
import { WIDGET_DICTIONARY } from '@/lib/widget/dictionary';
import { readEmbedRequest } from '@/lib/widget/embed-request';
import { safeSiteUrl } from '@/lib/widget/site-url';

type EmbedParams = Readonly<{ params: Promise<{ publicKey: string }> }>;

export async function generateMetadata({ params }: EmbedParams): Promise<Metadata> {
  const { publicKey } = await params;
  const { locale } = await readEmbedRequest(publicKey);

  return {
    title: WIDGET_DICTIONARY[locale].title,
    robots: { index: false, follow: false },
  };
}

export default async function EmbedPage({ params }: EmbedParams) {
  const { publicKey } = await params;
  const { config, locale } = await readEmbedRequest(publicKey);
  const dictionary = WIDGET_DICTIONARY[locale];

  return (
    <main className="h-full">
      {config ? (
        <EmbedChat
          config={config}
          publicKey={publicKey}
          locale={locale}
          dictionary={dictionary}
          siteUrl={safeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL)}
        />
      ) : (
        <UnavailablePanel title={dictionary.unavailableTitle} text={dictionary.unavailableText} />
      )}
    </main>
  );
}
