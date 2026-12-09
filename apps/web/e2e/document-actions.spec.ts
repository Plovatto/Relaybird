import { type APIRequestContext, expect, test } from '@playwright/test';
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

const HANDBOOK = { name: 'handbook.txt', mimeType: 'text/plain' } as const;
const PDF = { name: 'refund-policy.pdf', mimeType: 'application/pdf' } as const;

const READY_TIMEOUT_MS = 30_000;

const LABELS = {
  en: {
    menu: `Actions for ${HANDBOOK.name}`,
    delete: 'Delete',
    deleteTitle: 'Delete document',
    replace: 'Replace file',
    replaceTitle: 'Replace file',
  },
  pt: {
    menu: `Ações para ${HANDBOOK.name}`,
    delete: 'Excluir',
    deleteTitle: 'Excluir documento',
    replace: 'Substituir arquivo',
    replaceTitle: 'Substituir arquivo',
  },
} as const;

async function readyHandbook(request: APIRequestContext) {
  const document = await uploadDocument(request, {
    ...HANDBOOK,
    buffer: readFixture(HANDBOOK.name),
  });
  await waitForDocumentStatus(request, document, 'ready');
  return document;
}

test('RF-DOC-12 owner deletes a document and it leaves the list', async ({ page, request }) => {
  const account = await createAccount(request);
  await readyHandbook(request);
  await signIn(page, account);
  await openPage(page, '/en/app/knowledge');

  const link = page.getByRole('link', { name: HANDBOOK.name });
  await expect(link).toBeVisible();
  await page.getByRole('button', { name: LABELS.en.menu }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete document' });
  await expect(dialog).toContainText(HANDBOOK.name);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: LABELS.en.menu })).toBeFocused();
  await expect(link).toBeVisible();

  await page.getByRole('button', { name: LABELS.en.menu }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await dialog.getByRole('button', { name: 'Delete document' }).click();

  await expect(link).toHaveCount(0);
  await expect(page.getByText('No documents yet')).toBeVisible();
});

test('RF-DOC-12 deleting from the detail page returns to the list', async ({ page, request }) => {
  const account = await createAccount(request);
  const document = await readyHandbook(request);
  await signIn(page, account);
  await openPage(page, `/en/app/knowledge/${document.id}`);

  await page.getByRole('button', { name: LABELS.en.menu }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page
    .getByRole('dialog', { name: 'Delete document' })
    .getByRole('button', { name: 'Delete document' })
    .click();

  await expect(page).toHaveURL(/\/en\/app\/knowledge$/);
  await expect(page.getByText('No documents yet')).toBeVisible();
});

test('RF-DOC-10 owner replaces a file and the document becomes ready again', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  await readyHandbook(request);
  await signIn(page, account);
  await openPage(page, '/en/app/knowledge');

  const row = page.getByRole('row', { name: new RegExp(HANDBOOK.name) });
  await expect(row.getByText('Text', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: LABELS.en.menu }).click();
  await page.getByRole('menuitem', { name: 'Replace file' }).click();
  const dialog = page.getByRole('dialog', { name: 'Replace file' });
  await dialog.getByLabel('Choose file').setInputFiles({ ...PDF, buffer: readFixture(PDF.name) });

  await expect(dialog).toHaveCount(0);
  await expect(row.getByText('PDF', { exact: true })).toBeVisible();
  await expect(row.getByText('Ready')).toBeVisible({ timeout: READY_TIMEOUT_MS });
});

test('RF-DOC-05 replacing a file with the same content shows the duplicate message', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  const document = await readyHandbook(request);
  await signIn(page, account);
  await openPage(page, `/en/app/knowledge/${document.id}`);

  await page.getByRole('button', { name: LABELS.en.menu }).click();
  await page.getByRole('menuitem', { name: 'Replace file' }).click();
  const dialog = page.getByRole('dialog', { name: 'Replace file' });
  await dialog
    .getByLabel('Choose file')
    .setInputFiles({ ...HANDBOOK, buffer: readFixture(HANDBOOK.name) });

  await expect(dialog.getByRole('alert')).toContainText('This document has already been added.');
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 knowledge base with the menu and each dialog open has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      const labels = LABELS[locale];
      const account = await createAccount(request);
      await readyHandbook(request);
      await signIn(page, account);
      await openPage(page, `/${locale}/app/knowledge`, theme);

      await page.getByRole('button', { name: labels.menu }).click();
      await expect(page.getByRole('menu')).toBeVisible();
      await expectNoSeriousViolations(page);

      await page.getByRole('menuitem', { name: labels.delete, exact: true }).click();
      await expect(page.getByRole('dialog', { name: labels.deleteTitle })).toBeVisible();
      await expectNoSeriousViolations(page);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);

      await page.getByRole('button', { name: labels.menu }).click();
      await page.getByRole('menuitem', { name: labels.replace }).click();
      await expect(page.getByRole('dialog', { name: labels.replaceTitle })).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
