import type { Viewport } from 'next';
import type { ReactNode } from 'react';
import { HTML_LANG } from '@/lib/widget/dictionary';
import { readEmbedRequest } from '@/lib/widget/embed-request';
import { accentStyles } from '@/lib/widget/embed-view';
import '../embed.css';

type EmbedParams = Readonly<{ params: Promise<{ publicKey: string }> }>;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'light dark',
};

export default async function EmbedLayout({
  children,
  params,
}: Readonly<{ children: ReactNode }> & EmbedParams) {
  const { publicKey } = await params;
  const { config, locale, nonce } = await readEmbedRequest(publicKey);

  return (
    <html lang={HTML_LANG[locale]}>
      <head>{config ? <style nonce={nonce}>{accentStyles(config.color)}</style> : null}</head>
      <body>{children}</body>
    </html>
  );
}
