import { type APIRequestContext, expect, type Page } from '@playwright/test';
import { API_URL, createAccount, currentOrganizationId, WEB_ORIGIN } from './support';

export const CUSTOMER_ORIGIN = 'http://customer.example';
export const OTHER_ORIGIN = 'http://other.example';
export const UNKNOWN_PUBLIC_KEY = 'pk_live_unknownkey0000000000000';

type WidgetSettings = Readonly<{
  publicKey: string;
  color: string;
  position: 'right' | 'left';
  launcherLabel: string | null;
  hideBadge: boolean;
}>;

type PublicConfig = Readonly<{ assistantName: string; organizationName: string }>;

export type ConfiguredWidget = Readonly<{
  publicKey: string;
  assistantName: string;
  organizationName: string;
}>;

export async function createConfiguredWidget(
  request: APIRequestContext,
  allowedDomains: string[],
  testMode = false,
): Promise<ConfiguredWidget> {
  await createAccount(request);
  const organizationId = await currentOrganizationId(request);
  const current = await request.get(`${API_URL}/api/orgs/${organizationId}/widget`);
  expect(current.ok()).toBe(true);
  const { publicKey, color, position, launcherLabel, hideBadge } =
    (await current.json()) as WidgetSettings;

  const saved = await request.put(`${API_URL}/api/orgs/${organizationId}/widget`, {
    headers: { Origin: WEB_ORIGIN },
    data: { color, position, launcherLabel, hideBadge, allowedDomains, testMode },
  });
  expect(saved.ok()).toBe(true);

  const config = await request.get(`${API_URL}/api/widget/${publicKey}/config`);
  expect(config.ok()).toBe(true);
  const { assistantName, organizationName } = (await config.json()) as PublicConfig;
  return { publicKey, assistantName, organizationName };
}

export function hostPageHtml(embedUrl: string, publicKey: string): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Customer site</title></head>
<body>
<iframe id="relaybird" title="Support chat" src="${embedUrl}" allow="local-network-access" width="380" height="600"></iframe>
<script>
window.relaybirdMessages = [];
const frame = document.getElementById('relaybird');
const embedOrigin = new URL(frame.src).origin;
window.addEventListener('message', (event) => {
  if (event.source !== frame.contentWindow || event.origin !== embedOrigin) {
    return;
  }
  window.relaybirdMessages.push(event.data);
  if (event.data && event.data.type === 'ready') {
    frame.contentWindow.postMessage(
      { source: 'relaybird', type: 'init', publicKey: ${JSON.stringify(publicKey)}, pageUrl: location.origin + '/' },
      embedOrigin,
    );
  }
});
</script>
</body>
</html>`;
}

async function allowLocalNetworkFrames(page: Page, origin: string) {
  const context = page.context();
  if (context.browser()?.browserType().name() === 'chromium') {
    await context.grantPermissions(['local-network-access'], { origin });
  }
}

export async function serveHostPage(page: Page, origin: string, publicKey: string) {
  const embedUrl = `${WEB_ORIGIN}/embed/${publicKey}`;
  await allowLocalNetworkFrames(page, origin);
  await page.route(
    (url) => url.origin === origin,
    (route) => route.fulfill({ contentType: 'text/html', body: hostPageHtml(embedUrl, publicKey) }),
  );
}

export async function postToEmbed(page: Page, message: object) {
  await page.evaluate(
    ([payload, embedOrigin]) => {
      const frame = document.getElementById('relaybird');
      if (frame instanceof HTMLIFrameElement) {
        frame.contentWindow?.postMessage(payload, embedOrigin);
      }
    },
    [message, WEB_ORIGIN] as const,
  );
}

export async function receivedMessages(page: Page): Promise<unknown[]> {
  return page.evaluate(() => {
    const messages: unknown = Reflect.get(window, 'relaybirdMessages');
    return Array.isArray(messages) ? (messages as unknown[]) : [];
  });
}

export function cspDirective(csp: string | undefined, name: string): string | undefined {
  return csp?.split('; ').find((part) => part.startsWith(`${name} `));
}

export function isCloseMessage(message: unknown): boolean {
  return JSON.stringify(message) === JSON.stringify({ source: 'relaybird', type: 'close' });
}
