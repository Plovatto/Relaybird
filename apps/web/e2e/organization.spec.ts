import { expect, test } from '@playwright/test';
import {
  createAccount,
  createOrganization,
  expectNoSeriousViolations,
  locales,
  openPage,
  signIn,
  themes,
} from './support';

test('RF-ORG-01 user creates a second organization and switches to it', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request, { organizationName: 'Acme' }));
  await openPage(page, '/en/app');

  await page.getByRole('button', { name: 'Organization: Acme' }).click();
  await page.getByRole('button', { name: 'Create organization' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create organization' });
  await dialog.getByLabel('Organization name').fill('Globex');
  await dialog.getByRole('button', { name: 'Create organization' }).click();

  await expect(dialog).toBeHidden();
  const switcher = page.getByRole('button', { name: 'Organization: Globex' });
  await expect(switcher).toBeVisible();
  await switcher.click();
  await expect(page.getByRole('option', { name: /Globex/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByRole('option', { name: /Acme/ })).toHaveAttribute(
    'aria-selected',
    'false',
  );
});

test('RN-04 creating a fourth owned organization shows the limit message', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request, { organizationName: 'Acme' }));
  await createOrganization(request, 'Beta');
  await createOrganization(request, 'Gamma');
  await openPage(page, '/en/app');

  await page.getByRole('button', { name: 'Organization: Acme' }).click();
  await page.getByRole('button', { name: 'Create organization' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create organization' });
  await dialog.getByLabel('Organization name').fill('Delta');
  await dialog.getByRole('button', { name: 'Create organization' }).click();

  await expect(dialog.getByRole('alert')).toHaveText(
    'You have reached the maximum number of organizations.',
  );
  await expect(page.getByRole('button', { name: 'Organization: Acme' })).toBeVisible();
});

test('RF-ORG-03 owner edits the organization and the switcher shows the new name', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request, { organizationName: 'Acme' }));
  await openPage(page, '/en/app/settings/organization');

  await expect(page.getByLabel('Organization name')).toHaveValue('Acme');
  await expect(page.getByLabel('Time zone')).toHaveValue('America/Sao_Paulo');
  await page.getByLabel('Organization name').fill('Acme Labs');
  await page.getByLabel('Time zone').selectOption('Europe/Lisbon');
  await page.getByLabel('Assistant default language').selectOption('en');
  await page.getByRole('button', { name: 'Save changes' }).click();

  await expect(page.getByRole('status').filter({ hasText: 'Changes saved.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Organization: Acme Labs' })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Organization name')).toHaveValue('Acme Labs');
  await expect(page.getByLabel('Time zone')).toHaveValue('Europe/Lisbon');
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 organization settings page has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      await signIn(page, await createAccount(request));
      await openPage(page, `/${locale}/app/settings/organization`, theme);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('form')).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
