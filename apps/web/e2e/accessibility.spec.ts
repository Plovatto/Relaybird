import { test } from '@playwright/test';
import { expectNoSeriousViolations, locales, openPage, themes } from './support';

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 landing has no serious axe violations in ${locale} ${theme}`, async ({ page }) => {
      await openPage(page, `/${locale}`, theme);
      await expectNoSeriousViolations(page);
    });

    test(`RNF-07 app shell has no serious axe violations in ${locale} ${theme}`, async ({
      page,
    }) => {
      await openPage(page, `/${locale}/app`, theme);
      await expectNoSeriousViolations(page);
    });
  }
}
