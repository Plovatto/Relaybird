import { expect, test } from '@playwright/test';
import { createAccount, openPage, signIn } from './support';

test('desktop sidebar collapses and the state survives a reload', async ({ page, request }) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app');
  const sidebar = page.locator('#app-sidebar');
  await expect(sidebar).toHaveAttribute('data-collapsed', 'false');

  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(sidebar).toHaveAttribute('data-collapsed', 'true');

  await page.reload();
  await page.waitForLoadState('load');
  await expect(sidebar).toHaveAttribute('data-collapsed', 'true');
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
});
