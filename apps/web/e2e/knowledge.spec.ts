import { expect, test } from '@playwright/test';
import {
  createAccount,
  expectNoSeriousViolations,
  locales,
  openPage,
  signIn,
  themes,
} from './support';

test('RF-DOC-13 owner opens an empty knowledge base', async ({ page, request }) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/knowledge');

  await expect(page.getByRole('heading', { name: 'Knowledge base' })).toBeVisible();
  await expect(page.getByText('No documents yet')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Knowledge base usage' })).toContainText('0 of');
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 knowledge base page has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      await signIn(page, await createAccount(request));
      await openPage(page, `/${locale}/app/knowledge`, theme);
      await expect(page.getByRole('tab', { selected: true })).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
