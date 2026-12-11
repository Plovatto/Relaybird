import { expect, test } from '@playwright/test';
import { openPage } from './support';

test('RF-UI-06 the demo button signs in and opens the inbox with the demo banner', async ({
  page,
}) => {
  await openPage(page, '/en/login');

  await page.getByRole('button', { name: 'Try the demo as an agent' }).click();

  await expect(page).toHaveURL(/\/en\/app\/inbox$/);
  await expect(page.getByRole('note')).toContainText('Public demo');
});

test('RF-UI-06 the account page of the demo user offers no password, codes or deletion', async ({
  page,
}) => {
  await openPage(page, '/en/login');
  await page.getByRole('button', { name: 'Try the demo as an agent' }).click();
  await expect(page).toHaveURL(/\/en\/app\/inbox$/);

  await page.goto('/en/app/account');

  await expect(page.getByRole('heading', { name: 'Profile' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Password' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Recovery codes' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Delete account' })).toHaveCount(0);
});
