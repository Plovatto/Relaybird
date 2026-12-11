import { expect, test } from '@playwright/test';
import {
  createAccount,
  expectNoSeriousViolations,
  openPage,
  signIn,
  themes,
} from './support';

test('RF-HUM-07 the chosen presence persists after a reload', async ({ page, request }) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app');

  await page.getByRole('button', { name: /Online/ }).click();
  await page.getByRole('menuitemradio', { name: 'Away' }).click();
  await expect(page.getByRole('button', { name: /Away/ })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: /Away/ })).toBeVisible();
});

for (const theme of themes) {
  test(`RNF-07 the open presence menu has no serious axe violations in ${theme}`, async ({
    page,
    request,
  }) => {
    await signIn(page, await createAccount(request));
    await openPage(page, '/en/app', theme);

    await page.getByRole('button', { name: /Online/ }).click();
    await expect(page.getByRole('menuitemradio', { name: 'Away' })).toBeVisible();
    await expectNoSeriousViolations(page);
  });
}
