import { expect, test, type Page } from '@playwright/test';
import { expectNoSeriousViolations, locales, openPage, themes } from './support';

const PASSWORD = 'correct-horse-battery-staple';
const NEW_PASSWORD = 'a-brand-new-password-42';

function uniqueEmail() {
  return `recover-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

async function signUpAndCaptureCodes(page: Page, email: string) {
  await openPage(page, '/en/signup');
  await page.getByLabel('Name', { exact: true }).fill('Ana Souza');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Organization name', { exact: true }).fill('Acme');
  await page.getByRole('button', { name: 'Create account' }).click();
  const items = page.getByRole('list', { name: 'Recovery codes' }).getByRole('listitem');
  await expect(items).toHaveCount(8);
  const codes = (await items.allTextContents()).map((code) => code.trim());
  await page.getByRole('checkbox', { name: 'I saved my codes' }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/en\/app$/);
  return codes;
}

async function logOut(page: Page) {
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/en\/login$/);
}

test('RF-AUTH-07 user recovers access with a recovery code', async ({ page }) => {
  const email = uniqueEmail();
  const [code] = await signUpAndCaptureCodes(page, email);
  await logOut(page);

  await page.getByRole('link', { name: 'Forgot your password?' }).click();
  await expect(page).toHaveURL(/\/en\/recover$/);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Recovery code').fill((code ?? '').toLowerCase());
  await page.getByLabel('New password', { exact: true }).fill(NEW_PASSWORD);
  await page.getByRole('button', { name: 'Recover access' }).click();

  await expect(page.getByRole('heading', { name: 'Access recovered' })).toBeFocused();
  await expect(page.getByRole('status')).toHaveText('You have 7 recovery codes left.');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/en\/app$/);

  await logOut(page);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(NEW_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/en\/app$/);
});

test('RF-AUTH-07 a wrong recovery code is rejected', async ({ page }) => {
  const email = uniqueEmail();
  await signUpAndCaptureCodes(page, email);
  await logOut(page);

  await page.goto('/en/recover');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Recovery code').fill('AAAAA-AAAAA');
  await page.getByLabel('New password', { exact: true }).fill(NEW_PASSWORD);
  await page.getByRole('button', { name: 'Recover access' }).click();

  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'This recovery code is invalid.',
  );
  await expect(page).toHaveURL(/\/en\/recover$/);
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 recover page has no serious axe violations in ${locale} ${theme}`, async ({
      page,
    }) => {
      await openPage(page, `/${locale}/recover`, theme);
      await expectNoSeriousViolations(page);
    });
  }
}
