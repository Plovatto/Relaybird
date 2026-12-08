import { expect, test, type Page } from '@playwright/test';
import { expectNoSeriousViolations, locales, openPage, themes } from './support';

const PASSWORD = 'correct-horse-battery-staple';

function uniqueEmail() {
  return `login-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

async function signUp(page: Page, email: string) {
  await openPage(page, '/en/signup');
  await page.getByLabel('Name', { exact: true }).fill('Ana Souza');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Organization name', { exact: true }).fill('Acme');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByRole('checkbox', { name: 'I saved my codes' }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/en\/app$/);
}

async function logOut(page: Page) {
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/en\/login$/);
}

async function logIn(page: Page, email: string, password = PASSWORD) {
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test('RF-AUTH-03 user logs in and RF-AUTH-06 logs out', async ({ page }) => {
  const email = uniqueEmail();
  await signUp(page, email);

  await page.getByRole('button', { name: 'Account menu' }).click();
  await expect(page.getByText('Ana Souza')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Account menu' })).toBeFocused();

  await logOut(page);

  await logIn(page, email);
  await expect(page).toHaveURL(/\/en\/app$/);
});

test('RF-AUTH-03 wrong password shows the generic message', async ({ page }) => {
  await openPage(page, '/en/login');

  await logIn(page, uniqueEmail(), 'wrong-password-123');

  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'Incorrect email or password.',
  );
  await expect(page).toHaveURL(/\/en\/login$/);
});

test('RF-AUTH-03 login ignores an unsafe next and keeps a safe one', async ({ page }) => {
  const email = uniqueEmail();
  await signUp(page, email);
  await logOut(page);

  await page.goto('/en/login?next=//evil.com');
  await expect(page.getByRole('link', { name: 'Create account' })).toHaveAttribute(
    'href',
    '/en/signup',
  );
  await logIn(page, email);
  await expect(page).toHaveURL(/\/en\/app$/);
});

test('RF-AUTH-03 login links carry a safe next', async ({ page }) => {
  await openPage(page, '/en/login?next=/app/account');

  await expect(page.getByRole('link', { name: 'Create account' })).toHaveAttribute(
    'href',
    '/en/signup?next=%2Fapp%2Faccount',
  );
  await expect(page.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute(
    'href',
    '/en/recover?next=%2Fapp%2Faccount',
  );
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 login page has no serious axe violations in ${locale} ${theme}`, async ({
      page,
    }) => {
      await openPage(page, `/${locale}/login`, theme);
      await expectNoSeriousViolations(page);
    });
  }
}
