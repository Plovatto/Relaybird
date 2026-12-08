import { expect, test } from '@playwright/test';
import {
  createAccount,
  expectNoSeriousViolations,
  inviteAndAccept,
  locales,
  loginViaApi,
  openPage,
  signIn,
  themes,
} from './support';

test('RF-ORG-11 owner sees the login of an invited member', async ({
  page,
  request,
  playwright,
}) => {
  const owner = await createAccount(request, { organizationName: 'Acme' });
  const memberRequest = await playwright.request.newContext();
  const member = await createAccount(memberRequest, { name: 'Bea Costa' });
  await inviteAndAccept(request, memberRequest);
  await loginViaApi(memberRequest, member);
  await signIn(page, owner);

  await openPage(page, '/en/app/settings/organization');

  const section = page.getByRole('region', { name: 'Audit log' });
  const row = section.getByRole('row').filter({ hasText: 'Bea Costa' });
  await expect(row.getByRole('cell', { name: 'Login' })).toBeVisible();
  await memberRequest.dispose();
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 audit section has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      const owner = await createAccount(request);
      await loginViaApi(request, owner);
      await signIn(page, owner);

      await openPage(page, `/${locale}/app/settings/organization`, theme);

      await expect(page.getByRole('table')).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
