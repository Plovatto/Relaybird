import { readFileSync } from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import {
  type APIRequestContext,
  type Browser,
  expect,
  type Page,
  type PlaywrightWorkerArgs,
} from '@playwright/test';

export const locales = ['pt', 'en'] as const;
export const themes = ['light', 'dark'] as const;

export type Theme = (typeof themes)[number];

const THEME_STORAGE_KEY = 'theme';
const SESSION_COOKIE_NAME = 'rb_session';
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
export const WEB_ORIGIN = 'http://localhost:3100';

export const E2E_PASSWORD = 'correct-horse-battery-staple';

type SessionCookie = Awaited<ReturnType<APIRequestContext['storageState']>>['cookies'][number];

export type Account = Readonly<{
  email: string;
  password: string;
  name: string;
  organizationName: string;
  sessionCookie: SessionCookie;
}>;

export async function createAccount(
  request: APIRequestContext,
  overrides: Partial<Pick<Account, 'name' | 'organizationName'>> = {},
): Promise<Account> {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const name = overrides.name ?? 'Ana Souza';
  const organizationName = overrides.organizationName ?? 'Acme';
  const response = await request.post(`${API_URL}/api/auth/signup`, {
    headers: { Origin: WEB_ORIGIN },
    data: { name, email, password: E2E_PASSWORD, organizationName },
  });
  expect(response.status()).toBe(201);
  const { cookies } = await request.storageState();
  const sessionCookie = cookies.find((cookie) => cookie.name === SESSION_COOKIE_NAME);
  if (sessionCookie === undefined) {
    throw new Error('the sign-up response did not set the session cookie');
  }
  return { email, password: E2E_PASSWORD, name, organizationName, sessionCookie };
}

export async function createOrganization(request: APIRequestContext, name: string) {
  const response = await request.post(`${API_URL}/api/orgs`, {
    headers: { Origin: WEB_ORIGIN },
    data: { name },
  });
  expect(response.status()).toBe(201);
}

export type CreatedInvite = Readonly<{ url: string; token: string }>;

export async function createInvite(
  request: APIRequestContext,
  invite: Readonly<{ role: 'admin' | 'agent'; label?: string }>,
): Promise<CreatedInvite> {
  const organizationId = await currentOrganizationId(request);
  const response = await postJson(request, `/api/orgs/${organizationId}/invites`, invite);
  expect(response.status()).toBe(201);
  const { url, token } = (await response.json()) as CreatedInvite;
  return { url, token };
}

export async function acceptInvite(request: APIRequestContext, token: string) {
  const response = await postJson(request, `/api/invites/${token}/accept`);
  expect(response.status()).toBe(200);
}

export function readFixture(name: string): Buffer {
  return readFileSync(path.resolve('e2e', 'fixtures', name));
}

export type UploadedDocument = Readonly<{ id: string; organizationId: string }>;

export async function uploadDocument(
  request: APIRequestContext,
  file: Readonly<{ name: string; mimeType: string; buffer: Buffer }>,
): Promise<UploadedDocument> {
  const organizationId = await currentOrganizationId(request);
  const response = await request.post(`${API_URL}/api/orgs/${organizationId}/documents`, {
    headers: { Origin: WEB_ORIGIN },
    multipart: { file },
  });
  expect(response.status()).toBe(202);
  const { id } = (await response.json()) as { id: string };
  return { id, organizationId };
}

export async function waitForDocumentStatus(
  request: APIRequestContext,
  document: UploadedDocument,
  status: 'ready' | 'failed',
) {
  await expect
    .poll(
      async () => {
        const response = await request.get(
          `${API_URL}/api/orgs/${document.organizationId}/documents/${document.id}`,
        );
        return ((await response.json()) as { status: string }).status;
      },
      { timeout: 30_000 },
    )
    .toBe(status);
}

export async function addMember(
  playwright: PlaywrightWorkerArgs['playwright'],
  ownerRequest: APIRequestContext,
  role: 'admin' | 'agent',
  name: string,
): Promise<Account> {
  const { token } = await createInvite(ownerRequest, { role });

  const memberRequest = await playwright.request.newContext();
  const account = await createAccount(memberRequest, { name });
  await acceptInvite(memberRequest, token);
  await memberRequest.dispose();
  return account;
}

export async function signIn(page: Page, account: Account) {
  await page.context().addCookies([account.sessionCookie]);
}

async function saveProfileTheme(page: Page, theme: Theme) {
  const cookies = await page.context().cookies(API_URL);
  if (!cookies.some((cookie) => cookie.name === SESSION_COOKIE_NAME)) {
    return;
  }
  const response = await page.context().request.patch(`${API_URL}/api/me`, {
    headers: { Origin: WEB_ORIGIN },
    data: { theme },
  });
  expect(response.ok()).toBe(true);
}

export async function openPage(page: Page, path: string, theme: Theme = 'light') {
  await saveProfileTheme(page, theme);
  await page.addInitScript(
    ([key, value]) => {
      window.localStorage.setItem(key, value);
    },
    [THEME_STORAGE_KEY, theme] as const,
  );
  await page.goto(path);
  await page.waitForLoadState('load');
  if (theme === 'dark') {
    await expect(page.locator('html')).toHaveClass(/dark/);
  } else {
    await expect(page.locator('html')).not.toHaveClass(/dark/);
  }
}

export async function expectNoSeriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const blocking = violations
    .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      targets: violation.nodes.map((node) => node.target),
    }));
  expect(blocking).toEqual([]);
}

async function postJson(request: APIRequestContext, path: string, data?: object) {
  const response = await request.post(`${API_URL}${path}`, {
    headers: { Origin: WEB_ORIGIN },
    ...(data ? { data } : {}),
  });
  expect(response.ok()).toBe(true);
  return response;
}

export async function currentOrganizationId(request: APIRequestContext): Promise<string> {
  const response = await request.get(`${API_URL}/api/me`);
  expect(response.ok()).toBe(true);
  const me = (await response.json()) as { memberships: { organization: { id: string } }[] };
  const membership = me.memberships[0];
  if (membership === undefined) {
    throw new Error('the account has no organization');
  }
  return membership.organization.id;
}

export async function createFaqEntry(
  request: APIRequestContext,
  entry: Readonly<{ question: string; answer: string }>,
) {
  const organizationId = await currentOrganizationId(request);
  const response = await postJson(request, `/api/orgs/${organizationId}/faq`, entry);
  expect(response.status()).toBe(201);
}

export async function loginViaApi(request: APIRequestContext, account: Account) {
  await postJson(request, '/api/auth/login', { email: account.email, password: account.password });
}

export async function inviteAndAccept(
  ownerRequest: APIRequestContext,
  memberRequest: APIRequestContext,
  role: 'admin' | 'agent' = 'agent',
) {
  const { token } = await createInvite(ownerRequest, { role });
  await acceptInvite(memberRequest, token);
}

export async function openSecondSession(browser: Browser, account: Account) {
  const context = await browser.newContext();
  await loginViaApi(context.request, account);
  return context;
}

export async function deleteOwnedOrganizations(request: APIRequestContext, account: Account) {
  const me = await request.get(`${API_URL}/api/me`);
  expect(me.status()).toBe(200);
  const { memberships } = (await me.json()) as {
    memberships: { role: string; organization: { id: string; name: string } }[];
  };
  for (const { role, organization } of memberships) {
    if (role !== 'owner') {
      continue;
    }
    const response = await request.delete(`${API_URL}/api/orgs/${organization.id}`, {
      headers: { Origin: WEB_ORIGIN },
      data: { name: organization.name, password: account.password },
    });
    expect(response.status()).toBe(204);
  }
}
