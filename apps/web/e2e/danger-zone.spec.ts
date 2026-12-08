import { expect, test } from '@playwright/test';
import {
  addMember,
  createAccount,
  createOrganization,
  E2E_PASSWORD,
  expectNoSeriousViolations,
  openPage,
  signIn,
  themes,
} from './support';

test('RF-ORG-09 owner transfers ownership to an admin and becomes admin', async ({
  page,
  request,
  playwright,
}) => {
  const owner = await createAccount(request, { name: 'Ana Souza' });
  await addMember(playwright, request, 'admin', 'Bruno Lima');
  await signIn(page, owner);
  await openPage(page, '/en/app/settings/organization');

  await page.getByRole('button', { name: 'Transfer ownership' }).click();
  const dialog = page.getByRole('dialog', { name: 'Transfer ownership' });
  await dialog.getByLabel('New owner').selectOption({ index: 1 });
  await dialog.getByLabel('Your password').fill(E2E_PASSWORD);
  await dialog.getByRole('button', { name: 'Transfer ownership' }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Danger zone' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Team' }).click();
  const members = page.getByRole('table', { name: 'Members of the organization' });
  await expect(members.getByRole('row', { name: /Ana Souza/ })).toContainText('Admin');
  await expect(members.getByRole('row', { name: /Bruno Lima/ })).toContainText('Owner');
});

test('RF-ORG-10 owner deletes an organization', async ({ page, request }) => {
  await signIn(page, await createAccount(request, { organizationName: 'Acme' }));
  await createOrganization(request, 'Beta');
  await openPage(page, '/en/app/settings/organization');

  await page.getByRole('button', { name: 'Delete organization' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete organization' });
  await dialog.getByLabel('Your password').fill('wrong-password-here');
  await dialog.getByLabel('Type Acme to confirm').fill('Acme');
  await dialog.getByRole('button', { name: 'Delete organization' }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();

  await dialog.getByLabel('Your password').fill(E2E_PASSWORD);
  await dialog.getByRole('button', { name: 'Delete organization' }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Organization: Beta' })).toBeVisible();
});

for (const theme of themes) {
  for (const action of ['Transfer ownership', 'Delete organization']) {
    test(`RNF-07 ${action} dialog has no serious axe violations in ${theme}`, async ({
      page,
      request,
    }) => {
      await signIn(page, await createAccount(request));
      await openPage(page, '/en/app/settings/organization', theme);
      await page.getByRole('button', { name: action }).click();
      await expect(page.getByRole('dialog', { name: action })).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
