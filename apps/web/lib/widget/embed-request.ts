import { headers } from 'next/headers';
import { cache } from 'react';
import { NONCE_HEADER } from '../security/nonce';
import { type EmbedView, resolveEmbedView } from './embed-view';
import { EMBED_CONFIG_HEADER } from './forwarded-config';

export type EmbedRequest = EmbedView & Readonly<{ nonce: string | undefined }>;

export const readEmbedRequest = cache(async (publicKey: string): Promise<EmbedRequest> => {
  const requestHeaders = await headers();
  const view = resolveEmbedView({
    publicKey,
    forwardedHeader: requestHeaders.get(EMBED_CONFIG_HEADER),
    acceptLanguage: requestHeaders.get('accept-language'),
  });
  return { ...view, nonce: requestHeaders.get(NONCE_HEADER) ?? undefined };
});
