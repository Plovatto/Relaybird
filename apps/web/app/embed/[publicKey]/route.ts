import { safeSiteUrl } from '@relaybird/embed/site-url';
import { NONCE_HEADER } from '@/lib/security/nonce';
import { renderEmbedDocument } from '@/lib/widget/embed-document';
import { resolveEmbedView } from '@/lib/widget/embed-view';
import { EMBED_CONFIG_HEADER } from '@/lib/widget/forwarded-config';

export async function GET(request: Request, { params }: RouteContext<'/embed/[publicKey]'>) {
  const { publicKey } = await params;
  const view = resolveEmbedView({
    publicKey,
    forwardedHeader: request.headers.get(EMBED_CONFIG_HEADER),
    acceptLanguage: request.headers.get('accept-language'),
    locale: new URL(request.url).searchParams.get('locale'),
  });
  const html = renderEmbedDocument({
    ...view,
    publicKey,
    nonce: request.headers.get(NONCE_HEADER) ?? undefined,
    siteUrl: safeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL),
    apiUrl: safeSiteUrl(process.env.NEXT_PUBLIC_API_URL),
  });

  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow',
    },
  });
}
