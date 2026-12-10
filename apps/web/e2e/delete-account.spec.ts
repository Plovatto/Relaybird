import { expect, test } from '@playwright/test';
import {
  createAccount,
  deleteOwnedOrganizations,
  expectNoSeriousViolations,
  openPage,
  signIn,
} from './support';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
const WEB_ORIGIN = 'http://localhost:3100';

test('RF-AUTH-10 owner is told to delete the organization first', async ({ page, request }) => {
  const account = await createAccount(request, { organizationName: 'Acme' });
  await signIn(page, account);
  await openPage(page, '/en/app/account');

  await page.getByRole('button', { name: 'Delete my account' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete your account?' });
  await expect(dialog.getByRole('button', { name: 'Delete account' })).toBeDisabled();
  await dialog.getByLabel('Your password', { exact: true }).fill(account.password);
  await dialog.getByRole('button', { name: 'Delete account' }).click();

  await expect(dialog).toBeHidden();
  const notice = page.getByRole('alert').filter({ hasText: 'You still own organizations' });
  await expect(notice).toBeVisible();
  await expect(notice.getByRole('link', { name: 'Open settings of Acme' })).toBeVisible();
  await expect(page).toHaveURL(/\/en\/app\/account$/);
});

test('RF-AUTH-10 a user whose organization was deleted (through the API, A15) deletes the account and cannot log in again', async ({
  page,
  request,
}) => {
  const account = await createAccount(request, { organizationName: 'Acme' });
  await deleteOwnedOrganizations(request, account);
  await signIn(page, account);
  await openPage(page, '/en/app/account');

  await page.getByRole('button', { name: 'Delete my account' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete your account?' });
  await dialog.getByLabel('Your password', { exact: true }).fill(account.password);
  await dialog.getByRole('button', { name: 'Delete account' }).click();

  await expect(page).toHaveURL(/\/en\/login/);

  const login = await request.post(`${API_URL}/api/auth/login`, {
    headers: { Origin: WEB_ORIGIN },
    data: { email: account.email, password: account.password },
  });
  expect(login.status()).toBe(401);
});

test('RNF-07 account page has no serious axe violations with the delete dialog open', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/account');

  await page.getByRole('button', { name: 'Delete my account' }).click();
  await expect(page.getByRole('dialog', { name: 'Delete your account?' })).toBeVisible();
  await expectNoSeriousViolations(page);
});
