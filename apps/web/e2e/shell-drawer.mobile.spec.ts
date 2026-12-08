import { expect, test } from '@playwright/test';
import { createAccount, openPage, signIn } from './support';

test('mobile drawer opens with the menu button and Escape returns focus', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app');
  const sidebar = page.locator('#app-sidebar');
  const menuButton = page.getByRole('button', { name: 'Open menu' });
  await expect(sidebar).toHaveAttribute('data-open', 'false');

  await menuButton.click();
  await expect(sidebar).toHaveAttribute('data-open', 'true');
  await expect(page.getByRole('button', { name: 'Close menu' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(sidebar).toHaveAttribute('data-open', 'false');
  await expect(menuButton).toBeFocused();
});
