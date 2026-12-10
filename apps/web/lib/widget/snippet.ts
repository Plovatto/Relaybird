import { safeSiteUrl } from '@relaybird/embed/site-url';

export function resolveSiteUrl(configured: string | undefined, fallbackOrigin: string): string {
  return safeSiteUrl(configured) ?? fallbackOrigin;
}

export function buildInstallSnippet(siteUrl: string, publicKey: string): string {
  return `<script src="${siteUrl}/widget.js" data-key="${publicKey}" async></script>`;
}
