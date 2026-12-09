import { expect, test } from '@playwright/test';
import {
  createAccount,
  expectNoSeriousViolations,
  locales,
  openPage,
  signIn,
  themes,
} from './support';

test('RF-AI-01 owner changes the tone and the threshold and they persist after a reload', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/settings/assistant');

  await expect(page.getByLabel('Tone of voice')).toHaveValue('friendly');
  await page.getByLabel('Tone of voice').selectOption('formal');
  await page.getByLabel('Similarity threshold').fill('0.8');
  await page.getByRole('button', { name: 'Save changes' }).click();

  await expect(page.getByRole('status').filter({ hasText: 'Changes saved.' })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Tone of voice')).toHaveValue('formal');
  await expect(page.getByLabel('Similarity threshold')).toHaveValue('0.8');
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 assistant settings page has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      await signIn(page, await createAccount(request));
      await openPage(page, `/${locale}/app/settings/assistant`, theme);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('form')).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
