import { expect, test } from '@playwright/test';
import {
  createAccount,
  expectNoSeriousViolations,
  locales,
  openPage,
  signIn,
  themes,
} from './support';

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 landing has no serious axe violations in ${locale} ${theme}`, async ({ page }) => {
      await openPage(page, `/${locale}`, theme);
      await expectNoSeriousViolations(page);
    });

    test(`RNF-07 app shell has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      await signIn(page, await createAccount(request));
      await openPage(page, `/${locale}/app`, theme);
      await expect(page.locator('#app-sidebar')).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
