import { expect, test } from '@playwright/test';
import {
  createAccount,
  createInvite,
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

test('RF-ORG-04 owner creates an invite link and RF-ORG-06 revokes another', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  await createInvite(request, { role: 'agent', label: 'Carla' });
  await signIn(page, account);
  await openPage(page, '/en/app/settings/team');

  const pendingList = page.getByRole('list', { name: 'Pending invitations' });
  await expect(pendingList).toContainText('Carla');
  await page.getByRole('button', { name: 'Revoke Carla' }).click();
  await page
    .getByRole('dialog', { name: 'Revoke invitation' })
    .getByRole('button', { name: 'Revoke invitation' })
    .click();
  await expect(page.getByText('No pending invitations')).toBeVisible();

  await page.getByRole('button', { name: 'Invite member' }).click();
  const dialog = page.getByRole('dialog', { name: 'Invite member' });
  await dialog.getByLabel('Label (optional)').fill('Bruno');
  await dialog.getByRole('button', { name: 'Create invitation' }).click();

  await expect(page.getByLabel('Invitation link')).toHaveValue(/\/invite\/.+/);
  await expect(page.getByText(/You will not see this link again/)).toBeVisible();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(pendingList).toContainText('Bruno');
});

test('RN-06 owner sees the plan limit message when the plan has no seat left', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  await createInvite(request, { role: 'agent' });
  await signIn(page, account);
  await openPage(page, '/en/app/settings/team');

  await page.getByRole('button', { name: 'Invite member' }).click();
  await page.getByRole('button', { name: 'Create invitation' }).click();

  await expect(
    page.getByRole('dialog', { name: 'Invite member' }).getByRole('alert'),
  ).toContainText('Plan limit reached: 2 of 2 seats');
});

test('RNF-07 invite dialog has no serious axe violations when open', async ({ page, request }) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/settings/team');
  await page.getByRole('button', { name: 'Invite member' }).click();
  await expect(page.getByRole('dialog', { name: 'Invite member' })).toBeVisible();
  await expectNoSeriousViolations(page);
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
