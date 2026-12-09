import { expect, test } from '@playwright/test';
import {
  createAccount,
  expectNoSeriousViolations,
  locales,
  openPage,
  readFixture,
  signIn,
} from './support';

const PDF = { name: 'refund-policy.pdf', mimeType: 'application/pdf' } as const;
const DOCX = {
  name: 'support-hours.docx',
  mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
} as const;
const FAQ_CSV = { name: 'faq.csv', mimeType: 'text/csv' } as const;

const READY_TIMEOUT_MS = 30_000;

const labels = {
  pt: { url: 'Importar URL', csv: 'Importar CSV de FAQ', choose: 'Escolher arquivos' },
  en: { url: 'Import URL', csv: 'Import FAQ CSV', choose: 'Choose files' },
} as const;

test('RF-DOC-03 owner imports a FAQ CSV and it becomes ready', async ({ page, request }) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/knowledge');

  await page.getByRole('button', { name: labels.en.csv }).click();
  const dialog = page.getByRole('dialog', { name: labels.en.csv });
  await dialog.getByLabel('CSV file').setInputFiles({
    ...FAQ_CSV,
    buffer: readFixture(FAQ_CSV.name),
  });
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();

  await expect(dialog).toBeHidden();
  const row = page.getByRole('row', { name: new RegExp(FAQ_CSV.name) });
  await expect(row).toBeVisible();
  await expect(row.getByText('Ready')).toBeVisible({ timeout: READY_TIMEOUT_MS });
});

test('RF-DOC-03 a CSV without the expected columns lists its errors by row', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/knowledge');

  await page.getByRole('button', { name: labels.en.csv }).click();
  const dialog = page.getByRole('dialog', { name: labels.en.csv });
  await dialog.getByLabel('CSV file').setInputFiles({
    ...FAQ_CSV,
    buffer: Buffer.from('title,body\nHours,9 to 6\n'),
  });
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();

  const alert = dialog.getByRole('alert');
  await expect(alert.getByRole('listitem')).toHaveText([
    'Row 1, question: column not found in the header',
    'Row 1, answer: column not found in the header',
  ]);
});

test('SEG-12 importing a private address shows URL_BLOCKED', async ({ page, request }) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/knowledge');

  await page.getByRole('button', { name: labels.en.url }).click();
  const dialog = page.getByRole('dialog', { name: labels.en.url });
  await dialog.getByLabel('Page address').fill('http://127.0.0.1/');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();

  await expect(dialog.getByRole('alert')).toHaveText('This address cannot be imported.');
});

test('Phase 2 PDF, DOCX and CSV documents become ready from the browser', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/knowledge');

  await page.getByLabel(labels.en.choose).setInputFiles([
    { ...PDF, buffer: readFixture(PDF.name) },
    { ...DOCX, buffer: readFixture(DOCX.name) },
  ]);
  await page.getByRole('button', { name: labels.en.csv }).click();
  const dialog = page.getByRole('dialog', { name: labels.en.csv });
  await dialog.getByLabel('CSV file').setInputFiles({
    ...FAQ_CSV,
    buffer: readFixture(FAQ_CSV.name),
  });
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(dialog).toBeHidden();

  for (const file of [PDF, DOCX, FAQ_CSV]) {
    const row = page.getByRole('row', { name: new RegExp(file.name) });
    await expect(row).toBeVisible();
    await expect(row.getByText('Ready')).toBeVisible({ timeout: READY_TIMEOUT_MS });
  }
});

for (const locale of locales) {
  for (const kind of ['url', 'csv'] as const) {
    test(`RNF-07 knowledge base ${kind} import dialog has no serious axe violations in ${locale}`, async ({
      page,
      request,
    }) => {
      await signIn(page, await createAccount(request));
      await openPage(page, `/${locale}/app/knowledge`);

      await page.getByRole('button', { name: labels[locale][kind] }).click();

      await expect(page.getByRole('dialog', { name: labels[locale][kind] })).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
