import { expect, test } from '@playwright/test';
import {
  createAccount,
  expectNoSeriousViolations,
  locales,
  openPage,
  readFixture,
  signIn,
  themes,
  uploadDocument,
  waitForDocumentStatus,
} from './support';

const PDF = { name: 'refund-policy.pdf', mimeType: 'application/pdf' } as const;
const DOCX = {
  name: 'support-hours.docx',
  mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
} as const;
const HANDBOOK = { name: 'handbook.txt', mimeType: 'text/plain' } as const;

const READY_TIMEOUT_MS = 30_000;

test('RF-DOC-01 owner uploads a PDF and a DOCX and both become ready', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request));
  await openPage(page, '/en/app/knowledge');

  await page.getByLabel('Choose files').setInputFiles([
    { ...PDF, buffer: readFixture(PDF.name) },
    { ...DOCX, buffer: readFixture(DOCX.name) },
  ]);

  for (const file of [PDF, DOCX]) {
    const row = page.getByRole('row', { name: new RegExp(file.name) });
    await expect(row).toBeVisible();
    await expect(row.getByText('Ready')).toBeVisible({ timeout: READY_TIMEOUT_MS });
  }
});

test('RF-DOC-05 uploading the same file again shows the duplicate message', async ({
  page,
  request,
}) => {
  await signIn(page, await createAccount(request));
  const handbook = { ...HANDBOOK, buffer: readFixture(HANDBOOK.name) };
  const existing = await uploadDocument(request, handbook);
  await waitForDocumentStatus(request, existing, 'ready');
  await openPage(page, '/en/app/knowledge');

  await page.getByLabel('Choose files').setInputFiles(handbook);

  const alert = page.getByRole('region', { name: 'Uploads' }).getByRole('alert');
  await expect(alert).toContainText('This document has already been added.');
  await expect(alert.getByRole('link', { name: 'View existing document' })).toHaveAttribute(
    'href',
    `/en/app/knowledge/${existing.id}`,
  );
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 knowledge base upload has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      await signIn(page, await createAccount(request));
      await openPage(page, `/${locale}/app/knowledge`, theme);

      await page
        .getByLabel(locale === 'pt' ? 'Escolher arquivos' : 'Choose files')
        .setInputFiles({ ...HANDBOOK, buffer: readFixture(HANDBOOK.name) });

      await expect(page.getByRole('listitem').filter({ hasText: HANDBOOK.name })).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
