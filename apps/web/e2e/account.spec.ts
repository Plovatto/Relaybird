import { expect, test } from '@playwright/test';
import {
  createAccount,
  E2E_PASSWORD,
  expectNoSeriousViolations,
  locales,
  openPage,
  openSecondSession,
  signIn,
  themes,
} from './support';

const NEW_PASSWORD = 'another-long-passphrase-42';

test('RF-AUTH-08 user changes the password and logs in with the new one', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  await signIn(page, account);
  await openPage(page, '/en/app/account');

  await page.getByLabel('Current password', { exact: true }).fill(E2E_PASSWORD);
  await page.getByLabel('New password', { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel('Confirm new password', { exact: true }).fill(NEW_PASSWORD);
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Your other sessions were signed out.' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/en\/login$/);

  await page.getByLabel('Email', { exact: true }).fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill(NEW_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/en\/app$/);
});

test('RF-AUTH-09 user saves the profile language and theme', async ({ page, request }) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/account');

  await page.getByLabel('Name', { exact: true }).fill('Ana Maria');
  await page.getByLabel('Language', { exact: true }).selectOption('pt');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page).toHaveURL(/\/pt\/app\/account$/);

  await page.getByRole('radio', { name: 'Escuro' }).check({ force: true });
  await expect(page.locator('html')).toHaveClass(/dark/);

  await page.reload();
  await expect(page.getByLabel('Nome', { exact: true })).toHaveValue('Ana Maria');
  await expect(page.locator('html')).toHaveClass(/dark/);
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 account page has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      await signIn(page, await createAccount(request));
      await openPage(page, `/${locale}/app/account`, theme);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('form').first()).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}

test('RF-AUTH-05 a second browser context is signed out after the user ends its session', async ({
  page,
  browser,
  request,
}) => {
  const account = await createAccount(request);
  await signIn(page, account);
  await openPage(page, '/en/app/account');

  const secondContext = await openSecondSession(browser, account);
  const secondPage = await secondContext.newPage();

  await page.reload();
  await expect(page.getByRole('listitem').filter({ hasText: 'This device' })).toHaveCount(1);
  await page.getByRole('button', { name: /^End session on/ }).click();
  await page
    .getByRole('dialog', { name: 'End this session?' })
    .getByRole('button', { name: 'End session' })
    .click();
  await expect(page.getByRole('button', { name: /^End session on/ })).toHaveCount(0);

  await secondPage.goto('/en/app');
  await expect(secondPage).toHaveURL(/\/en\/login/);
  await secondContext.close();
});

test('RNF-07 account page has no serious axe violations with the confirm dialog open', async ({
  page,
  browser,
  request,
}) => {
  const account = await createAccount(request);
  await signIn(page, account);
  const secondContext = await openSecondSession(browser, account);
  await openPage(page, '/en/app/account');

  await page.getByRole('button', { name: 'End all other sessions' }).click();
  await expect(page.getByRole('dialog', { name: 'End all other sessions?' })).toBeVisible();
  await expectNoSeriousViolations(page);
  await secondContext.close();
});
