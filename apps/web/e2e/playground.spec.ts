import { type APIRequestContext, expect, test } from '@playwright/test';
import {
  createAccount,
  expectNoSeriousViolations,
  locales,
  openPage,
  signIn,
  themes,
  uploadDocument,
  waitForDocumentStatus,
} from './support';

const SENTENCE = 'Orders ship within two business days.';
const ANSWERABLE_QUESTION = 'Do orders ship within two business days?';
const UNRELATED_QUESTION = 'What is the weather like on Mars today?';
const FALLBACK_TEXT =
  "I couldn't find that in our knowledge base. Would you like to talk to a person?";

const LABELS = {
  en: { question: 'Question', ask: 'Ask', chunks: 'Retrieved chunks', answered: 'Answered' },
  pt: {
    question: 'Pergunta',
    ask: 'Perguntar',
    chunks: 'Trechos recuperados',
    answered: 'Respondida',
  },
} as const;

async function uploadShippingNote(request: APIRequestContext) {
  const document = await uploadDocument(request, {
    name: 'shipping.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(SENTENCE),
  });
  await waitForDocumentStatus(request, document, 'ready');
}

test('RF-AI-12 owner asks a question about an uploaded document and sees the answer with chunks and scores', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  await uploadShippingNote(request);
  await signIn(page, account);
  await openPage(page, '/en/app/playground');

  await page.getByLabel('Question', { exact: true }).fill(ANSWERABLE_QUESTION);
  await page.getByRole('button', { name: 'Ask' }).click();

  await expect(page.getByText('Answered', { exact: true })).toBeVisible();
  await expect(page.getByText(`${SENTENCE} [1]`)).toBeVisible();
  const chunks = page.getByRole('region', { name: 'Retrieved chunks' });
  await expect(chunks.getByText('shipping.txt')).toBeVisible();
  await expect(chunks.getByText(/^Score [01]\.\d{2}$/)).toBeVisible();
  await expect(chunks.getByText('Above threshold')).toBeVisible();
  await expect(chunks.getByText('Similarity threshold: 0.65')).toBeVisible();
  const details = page.getByRole('region', { name: 'Run details' });
  await expect(details.getByText('Generation')).toBeVisible();
  await expect(details.getByText(/^1 of \d+$/)).toBeVisible();
});

test('RN-09 an unrelated question shows the fallback answer', async ({ page, request }) => {
  const account = await createAccount(request);
  await uploadShippingNote(request);
  await signIn(page, account);
  await openPage(page, '/en/app/playground');

  await page.getByLabel('Question', { exact: true }).fill(UNRELATED_QUESTION);
  await page.getByLabel('Question', { exact: true }).press('Enter');

  await expect(page.getByText('No match', { exact: true })).toBeVisible();
  await expect(page.getByText(FALLBACK_TEXT)).toBeVisible();
  await expect(page.getByText('Below threshold')).toBeVisible();
  const details = page.getByRole('region', { name: 'Run details' });
  await expect(details.getByText('Search')).toBeVisible();
  await expect(details.getByText('Generation')).toHaveCount(0);
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 playground with an answer has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      const labels = LABELS[locale];
      const account = await createAccount(request);
      await uploadShippingNote(request);
      await signIn(page, account);
      await openPage(page, `/${locale}/app/playground`, theme);

      await page.getByLabel(labels.question, { exact: true }).fill(ANSWERABLE_QUESTION);
      await page.getByRole('button', { name: labels.ask }).click();
      await expect(page.getByText(labels.answered, { exact: true })).toBeVisible();
      await expect(page.getByRole('region', { name: labels.chunks })).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
