import { expect, test } from '@playwright/test';
import {
  createAccount,
  expectNoSeriousViolations,
  locales,
  openPage,
  signIn,
  themes,
} from './support';

test('RF-WID-08 owner changes color and domains and they persist after reload', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/settings/widget');

  await expect(page.getByLabel('Color', { exact: true })).toHaveValue('#2563eb');
  await expect(page.getByLabel('Installation snippet')).toContainText('data-key="pk_live_');
  await page.getByLabel('Color', { exact: true }).fill('#16a34a');
  await page.getByLabel('Side of the screen').selectOption('left');
  await page.getByRole('button', { name: 'Add domain' }).click();
  await page.getByLabel('Domain 1', { exact: true }).fill('Example.com');
  await page.getByRole('button', { name: 'Save changes' }).click();

  await expect(page.getByRole('status').filter({ hasText: 'Changes saved.' })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Color', { exact: true })).toHaveValue('#16a34a');
  await expect(page.getByLabel('Side of the screen')).toHaveValue('left');
  await expect(page.getByLabel('Domain 1', { exact: true })).toHaveValue('example.com');
});

test('RF-WID-08 the preview follows the color while the owner edits', async ({ page, request }) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/settings/widget');

  const launcher = page.locator('[data-widget-preview] .l');
  await expect(launcher).toBeVisible();
  await page.getByLabel('Color', { exact: true }).fill('#16a34a');

  await expect(launcher).toHaveCSS('background-color', 'rgb(22, 163, 74)');
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 widget settings page has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      await signIn(page, await createAccount(request));
      await openPage(page, `/${locale}/app/settings/widget`, theme);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('form').first()).toBeVisible();
      await expect(page.locator('[data-widget-preview] .l')).toBeVisible();
      await expect(page.locator('form').nth(1)).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
