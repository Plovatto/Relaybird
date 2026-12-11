import { createServer } from 'node:http';
import type { Page } from '@playwright/test';
import { type locales, WEB_ORIGIN } from './support';

export const CUSTOMER_ORIGIN = 'http://customer.example';
export const OTHER_ORIGIN = 'http://other.example';

const HOST_PAGE_PORT = 3200;
const HOST_PAGE_HOSTS = [CUSTOMER_ORIGIN, OTHER_ORIGIN].map((origin) => new URL(origin).hostname);

export const HOST_RESOLVER_RULES = HOST_PAGE_HOSTS.map(
  (host) => `MAP ${host} 127.0.0.1:${HOST_PAGE_PORT}`,
).join(', ');

const SNIPPET_PATH = '/snippet';

type PageLanguage = (typeof locales)[number];

export function snippetPageHtml(publicKey: string, lang: PageLanguage = 'en'): string {
  const safeKey = publicKey.replace(/[^A-Za-z0-9_]/g, '');
  return `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><title>Customer site</title></head>
<body>
<script async src="${WEB_ORIGIN}/widget.js" data-key="${safeKey}"></script>
</body>
</html>`;
}

export function hostPageHtml(): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Customer site</title></head>
<body>
<script>
window.relaybirdMessages = [];
const publicKey = new URLSearchParams(location.search).get('key') || '';
const embedOrigin = ${JSON.stringify(WEB_ORIGIN)};
const frame = document.createElement('iframe');
frame.id = 'relaybird';
frame.title = 'Support chat';
frame.width = '380';
frame.height = '600';
window.addEventListener('message', (event) => {
  if (event.source !== frame.contentWindow || event.origin !== embedOrigin) {
    return;
  }
  window.relaybirdMessages.push(event.data);
  if (event.data && event.data.type === 'ready') {
    frame.contentWindow.postMessage(
      { source: 'relaybird', type: 'init', publicKey, pageUrl: location.origin + '/' },
      embedOrigin,
    );
  }
});
frame.src = embedOrigin + '/embed/' + encodeURIComponent(publicKey);
document.body.append(frame);
</script>
</body>
</html>`;
}

function pageHtmlFor(url: URL): string {
  return url.pathname === SNIPPET_PATH
    ? snippetPageHtml(
        url.searchParams.get('key') ?? '',
        url.searchParams.get('lang') === 'pt' ? 'pt' : 'en',
      )
    : hostPageHtml();
}

async function routeHostPages(page: Page, origin: string) {
  if (page.context().browser()?.browserType().name() !== 'chromium') {
    await page.route(
      (url) => url.origin === origin,
      (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: pageHtmlFor(new URL(route.request().url())),
        }),
    );
  }
}

export async function openHostPage(page: Page, origin: string, publicKey: string) {
  await routeHostPages(page, origin);
  await page.goto(`${origin}/?key=${encodeURIComponent(publicKey)}`);
}

export async function openSnippetPage(
  page: Page,
  origin: string,
  publicKey: string,
  lang: PageLanguage = 'en',
) {
  await routeHostPages(page, origin);
  await page.goto(`${origin}${SNIPPET_PATH}?key=${encodeURIComponent(publicKey)}&lang=${lang}`);
}

export default async function startHostPageServer() {
  const server = createServer((request, response) => {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    response.end(pageHtmlFor(new URL(request.url ?? '/', 'http://localhost')));
  });
  await new Promise<void>((resolve) => server.listen(HOST_PAGE_PORT, '127.0.0.1', resolve));
  return () => new Promise<void>((resolve) => server.close(() => resolve()));
}
