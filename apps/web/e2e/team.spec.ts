import { expect, test } from '@playwright/test';
import {
  createAccount,
  expectNoSeriousViolations,
  locales,
  openPage,
  signIn,
  themes,
} from './support';

test('RN-02 owner reaches the team page from settings and sees self without controls', async ({
  page,
  request,
}) => {
  const account = await createAccount(request, { name: 'Ana Souza' });
  await signIn(page, account);
  await openPage(page, '/en/app/settings/organization');

  await page.getByRole('link', { name: 'Team' }).click();

  const row = page.getByRole('row', { name: /Ana Souza/ });
  await expect(row).toContainText(account.email);
  await expect(row).toContainText('Owner');
  await expect(row.getByRole('combobox')).toHaveCount(0);
  await expect(row.getByRole('button')).toHaveCount(0);
});

test('RF-ORG-08 owner sees no leave action for an owned organization', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request, { organizationName: 'Acme' }));
  await openPage(page, '/en/app/account');

  const section = page.getByRole('region', { name: 'My organizations' });
  await expect(section).toBeVisible();
  await expect(section.getByText('Acme')).toBeVisible();
  await expect(section.getByRole('button', { name: /Leave/ })).toHaveCount(0);
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 team page has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      await signIn(page, await createAccount(request));
      await openPage(page, `/${locale}/app/settings/team`, theme);
      await expect(page.getByRole('table')).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
