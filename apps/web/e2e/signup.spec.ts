import { expect, test, type Page } from '@playwright/test';
import { expectNoSeriousViolations, locales, openPage, themes } from './support';

const PASSWORD = 'correct-horse-battery-staple';

function uniqueEmail() {
  return `signup-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

const englishLabels = {
  name: 'Name',
  email: 'Email',
  password: 'Password',
  organization: 'Organization name',
  submit: 'Create account',
  codesList: 'Recovery codes',
};

const portugueseLabels = {
  name: 'Nome',
  email: 'E-mail',
  password: 'Senha',
  organization: 'Nome da organização',
  submit: 'Criar conta',
  codesList: 'Códigos de recuperação',
};

type Labels = typeof englishLabels;

async function fillSignup(page: Page, labels: Labels) {
  await page.getByLabel(labels.name, { exact: true }).fill('Ana Souza');
  await page.getByLabel(labels.email, { exact: true }).fill(uniqueEmail());
  await page.getByLabel(labels.password, { exact: true }).fill(PASSWORD);
  await page.getByLabel(labels.organization, { exact: true }).fill('Acme');
  await page.getByRole('button', { name: labels.submit }).click();
}

test('RF-AUTH-01 visitor signs up and sees the recovery codes', async ({ page }) => {
  await openPage(page, '/en/signup');
  await fillSignup(page, englishLabels);

  await expect(page.getByRole('heading', { name: 'Save your recovery codes' })).toBeFocused();
  await expect(
    page.getByRole('list', { name: englishLabels.codesList }).getByRole('listitem'),
  ).toHaveCount(8);
  const next = page.getByRole('button', { name: 'Continue' });
  await expect(next).toBeDisabled();
  await page.getByRole('checkbox', { name: 'I saved my codes' }).check();
  await expect(next).toBeEnabled();
  await next.click();
  await expect(page).toHaveURL(/\/en\/app$/);
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 sign-up and recovery codes screens have no serious axe violations in ${locale} ${theme}`, async ({
      page,
    }) => {
      const labels = locale === 'en' ? englishLabels : portugueseLabels;
      await openPage(page, `/${locale}/signup`, theme);
      await expectNoSeriousViolations(page);

      await fillSignup(page, labels);
      await expect(
        page.getByRole('list', { name: labels.codesList }).getByRole('listitem'),
      ).toHaveCount(8);
      await expectNoSeriousViolations(page);
    });
  }
}
