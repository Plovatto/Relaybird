import { expect, test } from '@playwright/test';
import {
  ANSWERABLE_QUESTION,
  askQuestion,
  PLAYGROUND_LABELS,
  SHIPPING_SENTENCE,
  UNRELATED_QUESTION,
  uploadShippingNote,
} from './playground-support';
import {
  createAccount,
  expectNoSeriousViolations,
  locales,
  openPage,
  signIn,
  themes,
} from './support';

const FALLBACK_TEXT =
  "I couldn't find that in our knowledge base. Would you like to talk to a person?";

test('RF-AI-12 owner asks a question about an uploaded document and sees the answer with chunks and scores', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  await uploadShippingNote(request);
  await signIn(page, account);
  await openPage(page, '/en/app/playground');

  await askQuestion(page, 'en', ANSWERABLE_QUESTION);

  await expect(page.getByText('Answered', { exact: true })).toBeVisible();
  const thread = page.getByRole('list', { name: 'Conversation' });
  await expect(thread.getByText(SHIPPING_SENTENCE)).toBeVisible();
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
  await expect(page.getByRole('list', { name: 'Conversation' })).toContainText(FALLBACK_TEXT);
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
      const labels = PLAYGROUND_LABELS[locale];
      const account = await createAccount(request);
      await uploadShippingNote(request);
      await signIn(page, account);
      await openPage(page, `/${locale}/app/playground`, theme);

      await askQuestion(page, locale, ANSWERABLE_QUESTION);
      await expect(page.getByText(labels.answered, { exact: true })).toBeVisible();
      await expect(page.getByRole('region', { name: labels.chunks })).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
