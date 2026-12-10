import { expect, test } from '@playwright/test';
import { createAccount, locales, openPage, signIn } from './support';

test('RF-ORG-02 anonymous visit to /app redirects to login and returns after login', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);

  await openPage(page, '/en/app');
  await expect(page).toHaveURL(/\/en\/login\?next=%2Fapp$/);

  await page.getByLabel('Email', { exact: true }).fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill(account.password);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/en\/app$/);
  await expect(page.locator('#app-sidebar')).toBeVisible();
});

test('RF-ORG-02 a session that disappears sends the user back to login', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app');
  await expect(page.locator('#app-sidebar')).toBeVisible();

  await page.context().clearCookies();
  await page.reload();

  await expect(page).toHaveURL(/\/en\/login\?next=%2Fapp$/);
});

test('RF-ORG-02 the organization switcher shows the current organization and role', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request, { organizationName: 'Globex' }));
  await openPage(page, '/en/app');

  await page.getByRole('button', { name: 'Organization: Globex' }).click();

  const option = page.getByRole('option', { name: /Globex/ });
  await expect(option).toHaveAttribute('aria-selected', 'true');
  await expect(option).toContainText('Owner');
  await expect(option).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Organization: Globex' })).toBeFocused();
});

test('RF-UI-02 an owner sees settings and /app/settings goes to the organization settings', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app');

  await expect(page.getByRole('link', { name: 'Settings' })).toHaveAttribute(
    'href',
    '/en/app/settings/organization',
  );

  await page.goto('/en/app/settings');
  await expect(page).toHaveURL(/\/en\/app\/settings\/organization$/);
});

for (const locale of locales) {
  test(`RF-ORG-02 the ${locale} root without a session ends on the login page`, async ({
    page,
  }) => {
    await openPage(page, `/${locale}`);

    await expect(page).toHaveURL(new RegExp(`/${locale}/login\\?next=%2Fapp$`));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test(`RF-ORG-02 the ${locale} root with a session ends on the panel`, async ({
    page,
    request,
  }) => {
    await signIn(page, await createAccount(request));
    await openPage(page, `/${locale}`);

    await expect(page).toHaveURL(new RegExp(`/${locale}/app$`));
    await expect(page.locator('#app-sidebar')).toBeVisible();
  });
}
