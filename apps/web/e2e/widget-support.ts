import { randomInt } from 'node:crypto';
import {
  type APIRequestContext,
  expect,
  type Frame,
  type FrameLocator,
  type Page,
} from '@playwright/test';
import { API_URL, createAccount, currentOrganizationId, type locales, WEB_ORIGIN } from './support';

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

export async function giveVisitorOwnAddress(page: Page) {
  const address = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;
  await page.route(`${API_URL}/api/widget/sessions`, (route) =>
    route.continue({ headers: { ...route.request().headers(), 'x-forwarded-for': address } }),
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

export const EMBED_COMPOSER_LABELS = { en: 'Your message', pt: 'Sua mensagem' } as const;

export async function askInEmbed(
  scope: Page | FrameLocator | Frame,
  locale: (typeof locales)[number],
  question: string,
) {
  const composer = scope.getByRole('textbox', { name: EMBED_COMPOSER_LABELS[locale] });
  await composer.fill(question);
  await composer.press('Enter');
}
