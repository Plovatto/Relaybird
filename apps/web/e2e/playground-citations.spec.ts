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

test('Phase 3 the playground shows chunks, scores and a citation for an answered question', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  await uploadShippingNote(request);
  await signIn(page, account);
  await openPage(page, '/en/app/playground');

  await askQuestion(page, 'en', ANSWERABLE_QUESTION);

  const chunks = page.getByRole('region', { name: 'Retrieved chunks' });
  await expect(chunks.getByText('shipping.txt')).toBeVisible();
  await expect(chunks.getByText(/^Score [01]\.\d{2}$/)).toBeVisible();
  await expect(chunks.getByText('Above threshold')).toBeVisible();
  const marker = page.getByRole('button', { name: PLAYGROUND_LABELS.en.marker });
  await marker.click();
  const popover = page.getByRole('dialog', { name: 'shipping.txt' });
  await expect(popover).toContainText(SHIPPING_SENTENCE);

  await page.keyboard.press('Escape');

  await expect(popover).toHaveCount(0);
  await expect(marker).toBeFocused();
});

test('RF-AI-02 a follow-up question stays in the thread until the conversation is cleared', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  await uploadShippingNote(request);
  await signIn(page, account);
  await openPage(page, '/en/app/playground');
  const turns = page.getByRole('list', { name: 'Conversation' }).getByRole('listitem');

  await askQuestion(page, 'en', ANSWERABLE_QUESTION);
  await expect(turns).toHaveCount(1);
  await askQuestion(page, 'en', UNRELATED_QUESTION);
  await expect(turns).toHaveCount(2);

  await page.getByRole('button', { name: 'Clear conversation' }).click();

  await expect(page.getByRole('list', { name: 'Conversation' })).toHaveCount(0);
  await expect(page.getByLabel('Question', { exact: true })).toBeFocused();
});

for (const locale of locales) {
  for (const theme of themes) {
    test(`RNF-07 playground with a citation popover open has no serious axe violations in ${locale} ${theme}`, async ({
      page,
      request,
    }) => {
      const labels = PLAYGROUND_LABELS[locale];
      const account = await createAccount(request);
      await uploadShippingNote(request);
      await signIn(page, account);
      await openPage(page, `/${locale}/app/playground`, theme);

      await askQuestion(page, locale, ANSWERABLE_QUESTION);
      await page.getByRole('button', { name: labels.marker }).click();
      await expect(page.getByRole('dialog', { name: 'shipping.txt' })).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
}
