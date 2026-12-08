import AxeBuilder from '@axe-core/playwright';
import {
  type APIRequestContext,
  expect,
  type Page,
  type PlaywrightWorkerArgs,
} from '@playwright/test';

export const locales = ['pt', 'en'] as const;
export const themes = ['light', 'dark'] as const;

export type Theme = (typeof themes)[number];

const THEME_STORAGE_KEY = 'theme';
const SESSION_COOKIE_NAME = 'rb_session';
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
const WEB_ORIGIN = 'http://localhost:3100';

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
  const me = await request.get(`${API_URL}/api/me`);
  expect(me.status()).toBe(200);
  const { memberships } = (await me.json()) as { memberships: { organization: { id: string } }[] };
  const organizationId = memberships[0]?.organization.id;
  if (organizationId === undefined) {
    throw new Error('the account has no organization to invite to');
  }
  const response = await request.post(`${API_URL}/api/orgs/${organizationId}/invites`, {
    headers: { Origin: WEB_ORIGIN },
    data: invite,
  });
  expect(response.status()).toBe(201);
  const { url, token } = (await response.json()) as CreatedInvite;
  return { url, token };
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
  const accept = await memberRequest.post(`${API_URL}/api/invites/${token}/accept`, {
    headers: { Origin: WEB_ORIGIN },
  });
  expect(accept.status()).toBe(200);
  await memberRequest.dispose();
  return account;
}

export async function signIn(page: Page, account: Account) {
  await page.context().addCookies([account.sessionCookie]);
}

export async function openPage(page: Page, path: string, theme: Theme = 'light') {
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

export async function loginViaApi(request: APIRequestContext, account: Account) {
  await postJson(request, '/api/auth/login', { email: account.email, password: account.password });
}

export async function inviteAndAccept(
  ownerRequest: APIRequestContext,
  memberRequest: APIRequestContext,
  role: 'admin' | 'agent' = 'agent',
) {
  const orgId = await currentOrganizationId(ownerRequest);
  const created = await postJson(ownerRequest, `/api/orgs/${orgId}/invites`, { role });
  const { token } = (await created.json()) as { token: string };
  await postJson(memberRequest, `/api/invites/${token}/accept`);
}
