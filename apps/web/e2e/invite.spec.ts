import { expect, test } from '@playwright/test';
import {
  createAccount,
  createInvite,
  E2E_PASSWORD,
  expectNoSeriousViolations,
  locales,
  openPage,
  signIn,
  themes,
} from './support';

test('RF-ORG-05 owner invites through the team page and a new visitor signs up from the link and joins', async ({
  page,
  browser,
  request,
}) => {
  await signIn(page, await createAccount(request, { organizationName: 'Acme' }));
  await openPage(page, '/en/app/settings/team');
  await page.getByRole('button', { name: 'Invite member' }).click();
  const dialog = page.getByRole('dialog', { name: 'Invite member' });
  await dialog.getByLabel('Label (optional)').fill('Carla');
  await dialog.getByRole('button', { name: 'Create invitation' }).click();
  const link = await page.getByLabel('Invitation link').inputValue();
  const invitePath = `/en${new URL(link).pathname}`;

  const visitor = await browser.newContext();
  const visitorPage = await visitor.newPage();
  await openPage(visitorPage, invitePath);
  await expect(visitorPage.getByRole('heading', { name: 'Join Acme' })).toBeVisible();
  await visitorPage.getByRole('link', { name: 'Create account' }).click();

  await expect(visitorPage.getByLabel('Organization name', { exact: true })).toHaveCount(0);
  await visitorPage.getByLabel('Name', { exact: true }).fill('Carla Dias');
  await visitorPage
    .getByLabel('Email', { exact: true })
    .fill(`invitee-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`);
  await visitorPage.getByLabel('Password', { exact: true }).fill(E2E_PASSWORD);
  await visitorPage.getByRole('button', { name: 'Create account' }).click();
  await visitorPage.getByRole('checkbox', { name: 'I saved my codes' }).check();
  await visitorPage.getByRole('button', { name: 'Continue' }).click();

  await expect(visitorPage).toHaveURL(new RegExp(`${invitePath}$`));
  await visitorPage.getByRole('button', { name: 'Accept invitation' }).click();

  await expect(visitorPage).toHaveURL(/\/en\/app$/);
  await expect(visitorPage.getByRole('button', { name: 'Organization: Acme' })).toBeVisible();
  await visitor.close();
});

test('RF-ORG-05 existing user logs in from the invite link and joins', async ({
  page,
  playwright,
  request,
}) => {
  await createAccount(request, { organizationName: 'Acme' });
  const { token } = await createInvite(request, { role: 'admin' });
  const guestRequest = await playwright.request.newContext();
  const guest = await createAccount(guestRequest, { name: 'Bruno Lima', organizationName: 'Beta' });
  await guestRequest.dispose();

  await openPage(page, `/en/invite/${token}`);
  await page.getByRole('main').getByRole('link', { name: 'Sign in' }).click();
  await page.getByLabel('Email', { exact: true }).fill(guest.email);
  await page.getByLabel('Password', { exact: true }).fill(guest.password);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(new RegExp(`/en/invite/${token}$`));
  await page.getByRole('button', { name: 'Accept invitation' }).click();

  await expect(page).toHaveURL(/\/en\/app$/);
  await expect(page.getByRole('button', { name: 'Organization: Acme' })).toBeVisible();
});

test('RF-ORG-05 a used invitation shows the unavailable state', async ({
  page,
  playwright,
  request,
}) => {
  await createAccount(request);
  const { token } = await createInvite(request, { role: 'agent' });
  const guestRequest = await playwright.request.newContext();
  await signIn(page, await createAccount(guestRequest));
  await guestRequest.dispose();

  await openPage(page, `/en/invite/${token}`);
  await page.getByRole('button', { name: 'Accept invitation' }).click();
  await expect(page).toHaveURL(/\/en\/app$/);

  await openPage(page, `/en/invite/${token}`);
  await expect(page.getByRole('heading', { name: 'Invitation unavailable' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to the dashboard' })).toBeVisible();
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 invite page has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      await createAccount(request);
      const { token } = await createInvite(request, { role: 'agent', label: 'Carla' });

      await openPage(page, `/${locale}/invite/${token}`, theme);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoSeriousViolations(page);

      await openPage(page, `/${locale}/invite/not-a-real-token`, theme);
      await expect(page.getByRole('link', { name: /dashboard|painel/ })).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
