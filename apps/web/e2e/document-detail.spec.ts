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

const HANDBOOK = { name: 'handbook.txt', mimeType: 'text/plain' } as const;

test('RF-DOC-13 owner opens a document uploaded through the API and sees its details', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  const document = await uploadDocument(request, {
    ...HANDBOOK,
    buffer: readFixture('handbook.txt'),
  });
  await waitForDocumentStatus(request, document, 'ready');
  await signIn(page, account);
  await openPage(page, `/en/app/knowledge/${document.id}`);

  await expect(page.getByRole('heading', { name: 'handbook.txt', level: 1 })).toBeVisible();
  await expect(page.getByText('Ready')).toBeVisible();
  await expect(page.getByText('Text', { exact: true })).toBeVisible();
  await expect(page.getByText('Orders are shipped within two business days.')).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Use in answers' })).toBeChecked();
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 document detail has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      const account = await createAccount(request);
      const document = await uploadDocument(request, {
        ...HANDBOOK,
        buffer: readFixture('handbook.txt'),
      });
      await waitForDocumentStatus(request, document, 'ready');
      await signIn(page, account);
      await openPage(page, `/${locale}/app/knowledge/${document.id}`, theme);
      await expect(page.getByRole('switch')).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
